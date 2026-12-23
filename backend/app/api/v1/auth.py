from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import (
    AUDIT_LOG,
    AuthStorageUnavailable,
    demo_auth_enabled,
    demo_farmer_login,
    demo_admin_login,
    complete_farmer_registration,
    logout,
    password_login,
    password_strength,
    refresh_session,
    register_farmer,
    request_otp,
    verify_otp,
)
from app.core.config import settings
from app.database.session import get_db
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.auth import AdminDemoLoginRequest, FarmerRegisterOtpRequest, FarmerRegisterRequest, FarmerRegisterVerifyRequest, LoginRequest, LogoutRequest, OTPRequest, OTPVerifyRequest, RefreshRequest

router = APIRouter(prefix='/auth', tags=['authentication'])
REFRESH_COOKIE = 'kl_refresh'
REFRESH_COOKIE_PATH = '/api/v1/auth'


def fail(exc: ValueError):
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={'success': False, 'message': str(exc), 'error_code': 'AUTH_ERROR'})


def fail_storage():
    raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail='Authentication service unavailable')


def _cookie_attributes(request: Request) -> tuple[bool, str]:
    secure = settings.environment.lower() in {'production', 'staging'} or request.url.scheme == 'https' or request.headers.get('x-forwarded-proto') == 'https'
    return secure, 'none' if secure else 'lax'


def _publish_auth_result(result: dict, response: Response, request: Request) -> dict:
    nested = 'data' in result and isinstance(result['data'], dict)
    value = dict(result['data'] if nested else result)
    refresh_token = value.pop('refresh_token', None)
    if refresh_token:
        secure, same_site = _cookie_attributes(request)
        response.set_cookie(
            key=REFRESH_COOKIE,
            value=refresh_token,
            max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
            httponly=True,
            secure=secure,
            samesite=same_site,
            path=REFRESH_COOKIE_PATH,
        )
    return {**result, 'data': value} if nested else value

@router.post('/login')
async def login(payload: LoginRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    try:
        result = await password_login(payload.identifier, payload.password, db=db)
        return _publish_auth_result({'success': True, 'message': 'Login successful', 'data': result}, response, request)
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)

@router.post('/farmer/request-otp')
async def farmer_request_otp(payload: OTPRequest, db: AsyncSession = Depends(get_db)):
    try:
        result = await request_otp(payload.destination, 'farmer_login', expected_role='FARMER', db=db)
        message = 'Development OTP generated; no external message was sent.' if result.get('delivery') == 'development_only' else 'OTP request accepted.'
        return {'success': True, 'message': message, 'data': result}
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/farmer/verify-otp')
async def farmer_verify_otp(payload: OTPVerifyRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    try:
        result = await verify_otp(payload.destination, payload.code, 'farmer_login', expected_role='FARMER', db=db)
        return _publish_auth_result({'success': True, 'message': 'Farmer identity verified', 'data': result}, response, request)
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/farmer/demo-login', include_in_schema=False)
async def farmer_demo_login(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    if not demo_auth_enabled():
        raise HTTPException(status_code=404, detail='Not found')
    try:
        result = await demo_farmer_login(db=db)
        return _publish_auth_result(
            {'success': True, 'message': 'Demo farmer session issued; records and payments are simulated.', 'data': result, 'demo': True},
            response,
            request,
        )
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/admin/demo-login', include_in_schema=False)
async def admin_demo_login(payload: AdminDemoLoginRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    if not demo_auth_enabled():
        raise HTTPException(status_code=404, detail='Not found')
    try:
        allowed_roles = {'SUPER_ADMIN', 'STATE_KMF_ADMIN', 'DISTRICT_ADMIN', 'SOCIETY_ADMIN', 'AI_DOCTOR', 'VETERINARY_DOCTOR', 'INSURANCE_OFFICER'}
        if payload.role not in allowed_roles:
            raise ValueError('A valid admin role is required')
        result = await demo_admin_login(payload.role, db=db)
        return _publish_auth_result({'success': True, 'message': 'Demo admin session issued; synthetic records only.', 'data': result, 'demo': True}, response, request)
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/farmer/login')
async def farmer_login(payload: LoginRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    try:
        result = await password_login(payload.identifier, payload.password, expected_role='FARMER', db=db)
        return _publish_auth_result({'success': True, 'message': 'Login successful', 'data': result}, response, request)
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)

@router.post('/farmer/register/request-otp')
async def farmer_register_request_otp(payload: FarmerRegisterOtpRequest, db: AsyncSession = Depends(get_db)):
    if not password_strength(payload.password):
        raise HTTPException(400, detail='Password must include upper, lower, and numeric characters')
    try:
        await register_farmer(f'pending:{payload.mobile_number}', payload.mobile_number, payload.full_name, payload.password, db=db)
        result = await request_otp(payload.mobile_number, 'farmer_registration', expected_role='FARMER', db=db)
        message = 'Development OTP generated; no external message was sent.' if result.get('delivery') == 'development_only' else 'OTP request accepted.'
        return {'success': True, 'message': message, 'data': result}
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/farmer/register/verify-otp')
async def farmer_register_verify_otp(payload: FarmerRegisterVerifyRequest, db: AsyncSession = Depends(get_db)):
    try:
        await verify_otp(payload.mobile_number, payload.code, 'farmer_registration', expected_role='FARMER', db=db)
        farmer = await complete_farmer_registration(payload.mobile_number, db=db)
        return {'success': True, 'message': 'Registration complete', 'data': {'farmer_id': farmer.identifier}}
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/farmer/register')
async def farmer_register(payload: FarmerRegisterRequest, db: AsyncSession = Depends(get_db)):
    if payload.password and not password_strength(payload.password):
        raise HTTPException(400, detail='Password must include upper, lower, and numeric characters')
    try:
        user = await register_farmer(payload.farmer_id, payload.mobile_number, payload.full_name, payload.password, db=db)
        return {'success': True, 'message': 'Registration submitted', 'data': {'id': user.id, 'status': user.status}}
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)

@router.post('/admin/login')
async def admin_login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    try:
        allowed_roles = {'SUPER_ADMIN', 'STATE_KMF_ADMIN', 'DISTRICT_ADMIN', 'SOCIETY_ADMIN', 'AI_DOCTOR', 'VETERINARY_DOCTOR', 'INSURANCE_OFFICER'}
        if payload.role not in allowed_roles: raise ValueError('A valid admin role is required')
        result = await password_login(payload.identifier, payload.password, require_otp=True, expected_role=payload.role, db=db)
        return {'success': True, 'message': 'Second-step verification required', 'data': result}
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/admin/request-otp')
async def admin_request_otp(payload: OTPRequest, db: AsyncSession = Depends(get_db)):
    try:
        result = await request_otp(payload.destination, 'admin_login', db=db)
        message = 'Development OTP generated; no external message was sent.' if result.get('delivery') == 'development_only' else 'OTP request accepted.'
        return {'success': True, 'message': message, 'data': result}
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)


@router.post('/admin/verify-otp')
async def admin_verify_otp(payload: OTPVerifyRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    try:
        allowed_roles = {'SUPER_ADMIN', 'STATE_KMF_ADMIN', 'DISTRICT_ADMIN', 'SOCIETY_ADMIN', 'AI_DOCTOR', 'VETERINARY_DOCTOR', 'INSURANCE_OFFICER'}
        if payload.role not in allowed_roles: raise ValueError('A valid admin role is required')
        result = await verify_otp(payload.destination, payload.code, 'admin_login', expected_role=payload.role, db=db)
        return _publish_auth_result({'success': True, 'message': 'Admin session issued', 'data': result}, response, request)
    except AuthStorageUnavailable:
        fail_storage()
    except ValueError as exc:
        fail(exc)

@router.post('/refresh')
async def refresh(payload: RefreshRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    refresh_token = payload.refresh_token or request.cookies.get(REFRESH_COOKIE)
    if not refresh_token:
        raise HTTPException(401, detail={'success': False, 'message': 'Refresh session is missing', 'error_code': 'INVALID_REFRESH_TOKEN'})
    try:
        result = await refresh_session(refresh_token, db=db)
        return _publish_auth_result({'success': True, 'message': 'Token refreshed', 'data': result}, response, request)
    except AuthStorageUnavailable:
        fail_storage()
    except Exception:
        raise HTTPException(401, detail={'success': False, 'message': 'Invalid refresh token', 'error_code': 'INVALID_REFRESH_TOKEN'}) from None


@router.post('/logout')
async def logout_route(
    payload: LogoutRequest,
    request: Request,
    response: Response,
    user: dict = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        await logout(user['id'], user['jti'], payload.all_sessions, db=db)
    except AuthStorageUnavailable:
        fail_storage()
    secure, same_site = _cookie_attributes(request)
    response.delete_cookie(key=REFRESH_COOKIE, path=REFRESH_COOKIE_PATH, httponly=True, secure=secure, samesite=same_site)
    return {'success': True, 'message': 'Logged out', 'data': None}


@router.get('/me')
async def me(user: dict = Depends(get_current_active_user)):
    return {
        'success': True,
        'message': 'Current user',
        'data': {
            'id': user['id'],
            'identifier': user['identifier'],
            'full_name': user['full_name'],
            'mobile_number': user.get('mobile_number'),
            'email': user.get('email'),
            'preferred_language': user.get('preferred_language'),
            'role': user['role'],
            'role_code': user['role_code'],
            'status': user['status'],
            'permissions': user['permissions'],
        },
    }


@router.get('/audit', include_in_schema=False, dependencies=[Depends(require_roles('super_admin'))])
async def audit():
    return AUDIT_LOG
