from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Protocol

from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.demo import DEMO_ADMIN_IDENTIFIERS, DEMO_FARMER_EMAIL, DEMO_FARMER_IDENTIFIER, DEMO_FARMER_MOBILE, DEMO_FARMER_NAME, DEMO_FARMER_USER_ID
from app.core.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.models.auth import AuthSession, AuthUser

ROLES = {"SUPER_ADMIN", "SOCIETY_ADMIN", "DAIRY_STAFF", "STATE_KMF_ADMIN", "AI_DOCTOR", "INSURANCE_OFFICER", "FARMER"}
ROLE_PERMISSIONS = {
    "SUPER_ADMIN": {"*:*"},
    "SOCIETY_ADMIN": {"farmers:read", "farmers:create", "farmers:update", "staff:read", "milk_collection:read", "milk_collection:create", "milk_collection:update", "milk_rates:read", "inventory:read", "reports:read", "reports:export", "notifications:read", "analytics:read"},
    "DAIRY_STAFF": {"farmers:read", "milk_collection:read", "milk_collection:create", "milk_collection:update", "payments:read", "inventory:read"},
    "STATE_KMF_ADMIN": {"analytics:read", "reports:read", "reports:export", "farmers:read", "milk_collection:read", "policies:read", "settings:read"},
    "AI_DOCTOR": {"animals:read", "animals:create", "animals:update", "health_records:read", "health_records:create", "treatments:create", "breeding:read", "breeding:create", "appointments:read", "appointments:update"},
    "INSURANCE_OFFICER": {"animals:read", "insurance:read", "insurance:create", "insurance:approve", "claims:read", "claims:update", "inspections:read", "reports:read"},
    "FARMER": {"profile:read", "profile:update", "milk_collection:read", "payments:read", "purchases:read", "appointments:read", "animals:read", "insurance:read", "reports:read", "support:create"},
}

ROLE_ALIASES = {
    "SUPER_ADMIN": "SUPER_ADMIN",
    "SOCIETY_ADMIN": "SOCIETY_ADMIN",
    "DAIRY_STAFF": "DAIRY_STAFF",
    "STATE_ADMIN": "STATE_KMF_ADMIN",
    "DISTRICT_ADMIN": "STATE_KMF_ADMIN",
    "STATE_KMF_ADMIN": "STATE_KMF_ADMIN",
    "AI_DOCTOR": "AI_DOCTOR",
    "VETERINARY_DOCTOR": "AI_DOCTOR",
    "DOCTOR": "AI_DOCTOR",
    "INSURANCE_OFFICER": "INSURANCE_OFFICER",
    "FARMER": "FARMER",
}
PORTAL_ROLE_NAMES = {
    "SUPER_ADMIN": "super_admin",
    "SOCIETY_ADMIN": "society_admin",
    "DAIRY_STAFF": "dairy_staff",
    "STATE_KMF_ADMIN": "state_admin",
    "AI_DOCTOR": "doctor",
    "INSURANCE_OFFICER": "insurance_officer",
    "FARMER": "farmer",
}


class OTPProvider(Protocol):
    async def send(self, destination: str, code: str) -> None: ...


class DevelopmentOTPProvider:
    async def send(self, destination: str, code: str) -> None:
        return None


class AuthStorageUnavailable(RuntimeError):
    pass


@dataclass
class User:
    id: str
    identifier: str
    full_name: str
    role: str
    password_hash: str | None = None
    mobile_number: str | None = None
    status: str = "active"
    failed_attempts: int = 0
    locked_until: datetime | None = None
    otp_hash: str | None = None
    otp_expires_at: datetime | None = None
    otp_attempts: int = 0
    otp_destination: str | None = None
    otp_purpose: str | None = None
    otp_consumed: bool = False
    sessions: dict[str, datetime] = field(default_factory=dict)
    email: str | None = None
    preferred_language: str = "en"
    village: str | None = None
    address: str | None = None


Account = User | AuthUser
USERS: dict[str, User] = {}
REFRESH_SESSIONS: dict[str, tuple[str, str]] = {}
AUDIT_LOG: list[dict] = []


def _is_vercel_runtime() -> bool:
    return bool(os.getenv("VERCEL_ENV")) or os.getenv("VERCEL") == "1"


def _development_mode() -> bool:
    return not _is_vercel_runtime() and settings.environment.lower() in {"development", "test"}


def demo_auth_enabled() -> bool:
    environment = settings.environment.lower()
    vercel_environment = os.getenv("VERCEL_ENV", "").lower()
    if _is_vercel_runtime():
        return vercel_environment == "preview" and environment not in {"production", "staging"}
    return environment in {"development", "test"}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _identifier_key(value: str) -> str:
    return value.strip().casefold()


def _mobile_key(value: str | None) -> str | None:
    if not value:
        return None
    digits = "".join(character for character in value if character.isdigit())
    return digits if len(digits) >= 7 else None


def _hash(value: str) -> str:
    return hmac.new(settings.jwt_secret_key.encode(), value.encode(), hashlib.sha256).hexdigest()


def _role_code(value: str | None) -> str:
    normalized = (value or "").strip().replace("-", "_").upper()
    return ROLE_ALIASES.get(normalized, normalized)


def portal_role(value: str | None) -> str:
    role_code = _role_code(value)
    return PORTAL_ROLE_NAMES.get(role_code, (value or "").strip().lower())


def audit(action: str, user_id: str | None, **meta) -> None:
    AUDIT_LOG.append({"action": action, "user_id": user_id, "at": _now().isoformat(), **meta})


def seed_users() -> None:
    if USERS or not _development_mode():
        return
    entries = [
        ("superadmin@ksheeralink.local", "Super Admin", "SUPER_ADMIN", "Admin@12345", None),
        ("district.admin@ksheeralink.local", "District Admin", "STATE_KMF_ADMIN", "Admin@12345", None),
        ("society.admin@ksheeralink.local", "Dairy Society Admin", "SOCIETY_ADMIN", "Admin@12345", None),
        ("vet.doctor@ksheeralink.local", "Veterinary Doctor", "AI_DOCTOR", "Doctor@12345", None),
        ("insurance.officer@ksheeralink.local", "Insurance Officer", "INSURANCE_OFFICER", "Insurance@12345", None),
        (DEMO_FARMER_IDENTIFIER, DEMO_FARMER_NAME, "FARMER", None, DEMO_FARMER_MOBILE),
    ]
    for identifier, full_name, role, password, mobile_number in entries:
        user = User(
            DEMO_FARMER_USER_ID if role == "FARMER" else str(uuid.uuid4()),
            identifier,
            full_name,
            role,
            hash_password(password) if password else None,
            mobile_number,
            email=DEMO_FARMER_EMAIL if role == "FARMER" else None,
        )
        USERS[_identifier_key(identifier)] = user


if _development_mode():
    seed_users()


def _memory_user_by_identifier(identifier: str) -> User | None:
    key = _identifier_key(identifier)
    user = USERS.get(key)
    if user:
        return user
    mobile_key = _mobile_key(identifier)
    if not mobile_key:
        return None
    return next((item for item in USERS.values() if _mobile_key(item.mobile_number) == mobile_key), None)


def get_user(user_id: str) -> User | None:
    return next((user for user in USERS.values() if user.id == user_id), None)


async def get_account_by_id(user_id: str, db: AsyncSession | None = None) -> Account | None:
    if db is not None:
        try:
            result = await db.execute(select(AuthUser).where(AuthUser.id == user_id))
            account = result.scalar_one_or_none()
            if account is not None:
                return account
        except SQLAlchemyError:
            await db.rollback()
            if not _development_mode():
                raise AuthStorageUnavailable from None
    return get_user(user_id) if _development_mode() else None


async def _find_account(identifier: str, db: AsyncSession | None = None) -> Account | None:
    if db is not None:
        key = _identifier_key(identifier)
        # Keep the previously published demo Farmer ID working while the
        # persisted account remains keyed by the current configured ID.
        if key == "kl-far-0426":
            key = _identifier_key(DEMO_FARMER_IDENTIFIER)
        mobile_key = _mobile_key(identifier)
        predicates = [AuthUser.identifier_key == key]
        if mobile_key:
            predicates.append(AuthUser.mobile_key == mobile_key)
        try:
            result = await db.execute(select(AuthUser).where(or_(*predicates)))
            account = result.scalar_one_or_none()
            if account is not None:
                return account
        except SQLAlchemyError:
            await db.rollback()
            if not _development_mode():
                raise AuthStorageUnavailable from None
    if _development_mode() and _identifier_key(identifier) == "kl-far-0426":
        return _memory_user_by_identifier(DEMO_FARMER_IDENTIFIER)
    return _memory_user_by_identifier(identifier) if _development_mode() else None


async def _commit_account(account: Account, db: AsyncSession | None) -> None:
    if not isinstance(account, AuthUser):
        return
    if db is None:
        raise AuthStorageUnavailable
    try:
        await db.commit()
    except SQLAlchemyError:
        await db.rollback()
        raise AuthStorageUnavailable from None


def _new_token_pair(user: Account) -> tuple[dict, str, str, str, datetime]:
    jti = str(uuid.uuid4())
    access_token = create_access_token(user.id, role=user.role, jti=jti)
    refresh_token = create_refresh_token(user.id, role=user.role, jti=jti)
    expires_at = _now() + timedelta(days=settings.refresh_token_expire_days)
    return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}, jti, refresh_token, _hash(refresh_token), expires_at


async def issue_session(user: Account, db: AsyncSession | None = None) -> dict:
    token_pair, jti, refresh_token, refresh_hash, expires_at = _new_token_pair(user)
    user.failed_attempts = 0
    user.locked_until = None
    if isinstance(user, AuthUser):
        if db is None:
            raise AuthStorageUnavailable
        db.add(AuthSession(id=jti, user_id=user.id, refresh_token_hash=refresh_hash, expires_at=expires_at))
        try:
            await db.commit()
        except SQLAlchemyError:
            await db.rollback()
            raise AuthStorageUnavailable from None
    else:
        user.sessions[jti] = expires_at
        REFRESH_SESSIONS[refresh_hash] = (user.id, jti)
    audit("login", user.id, role=user.role)
    return token_pair


async def demo_farmer_login(db: AsyncSession | None = None) -> dict:
    if not demo_auth_enabled():
        raise ValueError("Demo sign-in is unavailable in this environment")
    if db is None:
        raise AuthStorageUnavailable
    try:
        account = await db.get(AuthUser, DEMO_FARMER_USER_ID)
    except SQLAlchemyError:
        await db.rollback()
        raise AuthStorageUnavailable from None
    if (
        account is None
        or account.identifier_key != _identifier_key(DEMO_FARMER_IDENTIFIER)
        or account.mobile_key != _mobile_key(DEMO_FARMER_MOBILE)
        or account.role != "FARMER"
        or account.status != "active"
    ):
        raise ValueError("The persisted demo farmer account is not configured")
    return await issue_session(account, db)


async def demo_admin_login(role: str, db: AsyncSession | None = None) -> dict:
    if not demo_auth_enabled():
        raise ValueError("Demo sign-in is unavailable in this environment")
    if db is None:
        raise AuthStorageUnavailable
    role_code = _role_code(role)
    demo_identifiers = {
        "SUPER_ADMIN": "superadmin@ksheeralink.local",
        "STATE_KMF_ADMIN": "district.admin@ksheeralink.local",
        "SOCIETY_ADMIN": "society.admin@ksheeralink.local",
        "AI_DOCTOR": "vet.doctor@ksheeralink.local",
        "INSURANCE_OFFICER": "insurance.officer@ksheeralink.local",
    }
    demo_identifier = demo_identifiers.get(role_code)
    if not demo_identifier:
        raise ValueError("A valid admin role is required")
    account = await _find_account(demo_identifier, db)
    if account is None or account.status != "active" or account.role != role_code:
        raise ValueError("The persisted demo account is not configured for this role")
    return await issue_session(account, db)


async def password_login(
    identifier: str,
    password: str,
    require_otp: bool = False,
    expected_role: str | None = None,
    db: AsyncSession | None = None,
) -> dict:
    user = await _find_account(identifier, db)
    if user is not None and not demo_auth_enabled() and _identifier_key(user.identifier) in {item.casefold() for item in DEMO_ADMIN_IDENTIFIERS}:
        audit("failed_login", user.id, reason="demo_account_disabled")
        raise ValueError("Invalid credentials")
    expected = _role_code(expected_role) if expected_role else None
    if expected and (not user or user.role != expected):
        audit("failed_login", user.id if user else None, reason="role_mismatch", expected_role=expected)
        raise ValueError("This account is not assigned to the selected role")
    if not user or not user.password_hash or user.status != "active":
        audit("failed_login", user.id if user else None, reason="invalid_credentials")
        raise ValueError("Invalid credentials")
    if user.locked_until and _as_utc(user.locked_until) > _now():
        raise ValueError("Account temporarily locked")
    if not verify_password(password, user.password_hash):
        user.failed_attempts += 1
        if user.failed_attempts >= settings.max_login_attempts:
            user.locked_until = _now() + timedelta(minutes=15)
            user.status = "locked"
        await _commit_account(user, db)
        audit("failed_login", user.id, reason="invalid_password")
        raise ValueError("Invalid credentials")
    if require_otp:
        await request_otp(user.identifier, "admin_login", expected_role=user.role, db=db)
        return {"requires_otp": True, "user_id": user.id, "message": "Verification code sent"}
    return await issue_session(user, db)


async def request_otp(
    destination: str,
    purpose: str,
    expected_role: str | None = None,
    db: AsyncSession | None = None,
) -> dict:
    user = await _find_account(destination, db)
    expected = _role_code(expected_role) if expected_role else None
    if expected and (not user or user.role != expected):
        raise ValueError("This account is not assigned to the selected role")
    allowed_status = "pending" if purpose == "farmer_registration" else "active"
    if not user or user.status != allowed_status:
        raise ValueError("Account not found")
    if not _development_mode():
        raise ValueError("OTP delivery is not configured for this environment")
    code = "123456"
    user.otp_hash = _hash(code)
    user.otp_expires_at = _now() + timedelta(minutes=settings.otp_expiry_minutes)
    user.otp_attempts = 0
    user.otp_consumed = False
    user.otp_destination = destination
    user.otp_purpose = purpose
    await _commit_account(user, db)
    await DevelopmentOTPProvider().send(destination, code)
    audit("otp_request", user.id, purpose=purpose, delivery="simulated")
    return {
        "status": "simulated",
        "delivery": "development_only",
        "message": "No SMS or email was sent.",
        "demo_code": code,
        "expires_in_seconds": settings.otp_expiry_minutes * 60,
    }


async def verify_otp(
    destination: str,
    code: str,
    purpose: str,
    expected_role: str | None = None,
    db: AsyncSession | None = None,
) -> dict:
    user = await _find_account(destination, db)
    expected = _role_code(expected_role) if expected_role else None
    if expected and (not user or user.role != expected):
        raise ValueError("This account is not assigned to the selected role")
    allowed_status = "pending" if purpose == "farmer_registration" else "active"
    if (
        not user
        or user.status != allowed_status
        or user.otp_purpose != purpose
        or user.otp_consumed
        or not user.otp_expires_at
        or _as_utc(user.otp_expires_at) <= _now()
    ):
        raise ValueError("Invalid or expired OTP")
    user.otp_attempts += 1
    if user.otp_attempts > 5:
        await _commit_account(user, db)
        raise ValueError("OTP verification limit exceeded")
    if not hmac.compare_digest(user.otp_hash or "", _hash(code)):
        await _commit_account(user, db)
        audit("failed_otp", user.id)
        raise ValueError("Invalid OTP")
    user.otp_consumed = True
    if purpose == "farmer_registration":
        await _commit_account(user, db)
        audit("otp_verification", user.id, purpose=purpose)
        return {"registration_verified": True}
    await _commit_account(user, db)
    audit("otp_verification", user.id, purpose=purpose)
    return await issue_session(user, db)


async def _new_farmer_identifier(db: AsyncSession | None) -> str:
    for _ in range(20):
        identifier = f"KL-FAR-{secrets.randbelow(900_000) + 100_000}"
        key = _identifier_key(identifier)
        if db is not None:
            try:
                result = await db.execute(select(AuthUser.id).where(AuthUser.identifier_key == key))
                if result.scalar_one_or_none() is None:
                    return identifier
            except SQLAlchemyError:
                await db.rollback()
                if not _development_mode():
                    raise AuthStorageUnavailable from None
                db = None
        if key not in USERS:
            return identifier
    raise ValueError("Unable to assign a Farmer ID")


async def complete_farmer_registration(mobile_number: str, db: AsyncSession | None = None) -> Account:
    user = await _find_account(mobile_number, db)
    if not user or user.role != "FARMER" or user.status != "pending" or user.otp_purpose != "farmer_registration" or not user.otp_consumed:
        raise ValueError("Registration request not found")
    identifier = await _new_farmer_identifier(db if isinstance(user, AuthUser) else None)
    old_key = _identifier_key(user.identifier)
    user.identifier = identifier
    user.identifier_key = _identifier_key(identifier) if isinstance(user, AuthUser) else user.identifier_key
    user.status = "active"
    user.otp_hash = None
    user.otp_expires_at = None
    user.otp_purpose = None
    user.otp_destination = None
    user.otp_consumed = True
    await _commit_account(user, db)
    if isinstance(user, User):
        USERS.pop(old_key, None)
        USERS[_identifier_key(identifier)] = user
    audit("registration_complete", user.id)
    return user


async def register_farmer(
    identifier: str | None,
    mobile: str,
    name: str,
    password: str | None = None,
    db: AsyncSession | None = None,
) -> Account:
    identifier_value = (identifier or f"pending:{mobile}").strip()
    identifier_key = _identifier_key(identifier_value)
    mobile_key = _mobile_key(mobile)
    if not mobile_key:
        raise ValueError("Enter a valid mobile number")
    if db is not None:
        try:
            existing = await db.execute(
                select(AuthUser.id).where(
                    or_(AuthUser.identifier_key == identifier_key, AuthUser.mobile_key == mobile_key)
                )
            )
            if existing.scalar_one_or_none() is not None:
                raise ValueError("Account already exists")
            user = AuthUser(
                id=str(uuid.uuid4()),
                identifier=identifier_value,
                identifier_key=identifier_key,
                full_name=" ".join(name.split()),
                role="FARMER",
                password_hash=hash_password(password) if password else None,
                mobile_number=mobile.strip(),
                mobile_key=mobile_key,
                status="pending",
                otp_consumed=True,
            )
            db.add(user)
            await db.commit()
            audit("registration", user.id)
            return user
        except ValueError:
            await db.rollback()
            raise
        except IntegrityError:
            await db.rollback()
            raise ValueError("Account already exists") from None
        except SQLAlchemyError:
            await db.rollback()
            if not _development_mode():
                raise AuthStorageUnavailable from None
    if not _development_mode():
        raise AuthStorageUnavailable
    if identifier_key in USERS or any(_mobile_key(item.mobile_number) == mobile_key for item in USERS.values()):
        raise ValueError("Account already exists")
    user = User(
        str(uuid.uuid4()),
        identifier_value,
        " ".join(name.split()),
        "FARMER",
        hash_password(password) if password else None,
        mobile.strip(),
        status="pending",
    )
    USERS[identifier_key] = user
    audit("registration", user.id)
    return user


async def update_farmer_profile(user_id: str, changes: dict, db: AsyncSession | None = None) -> Account:
    user = await get_account_by_id(user_id, db)
    if not user or user.role != "FARMER" or user.status != "active":
        raise ValueError("Farmer account not found")
    for field_name in ("full_name", "email", "preferred_language", "village", "address"):
        value = changes.get(field_name)
        if value is not None:
            setattr(user, field_name, " ".join(value.split()) if isinstance(value, str) else value)
    await _commit_account(user, db)
    audit("profile_updated", user.id)
    return user


def password_strength(password: str) -> bool:
    return len(password) >= 8 and any(character.isupper() for character in password) and any(character.islower() for character in password) and any(character.isdigit() for character in password)


async def refresh_session(refresh_token: str, db: AsyncSession | None = None) -> dict:
    from app.core.security import decode_token

    payload = decode_token(refresh_token, "refresh")
    user_id = payload["sub"]
    jti = payload.get("jti")
    if not jti:
        raise ValueError("Refresh session revoked")
    refresh_hash = _hash(refresh_token)
    now = _now()

    if db is not None:
        try:
            result = await db.execute(
                select(AuthSession)
                .where(AuthSession.id == jti, AuthSession.user_id == user_id)
                .with_for_update()
            )
            session = result.scalar_one_or_none()
            user = await get_account_by_id(user_id, db)
            if (
                session
                and session.refresh_token_hash == refresh_hash
                and session.revoked_at is None
                and _as_utc(session.expires_at) > now
                and user
                and user.status == "active"
                and user.role == payload.get("role")
            ):
                session.revoked_at = now
                token_pair, new_jti, _, new_hash, expires_at = _new_token_pair(user)
                db.add(AuthSession(id=new_jti, user_id=user.id, refresh_token_hash=new_hash, expires_at=expires_at))
                user.failed_attempts = 0
                await db.commit()
                audit("refresh", user.id, role=user.role)
                return token_pair
            await db.rollback()
        except SQLAlchemyError:
            await db.rollback()
            if not _development_mode():
                raise AuthStorageUnavailable from None

    if not _development_mode():
        raise ValueError("Refresh session revoked")
    mapping = REFRESH_SESSIONS.pop(refresh_hash, None)
    user = get_user(user_id)
    expires_at = user.sessions.get(jti) if user else None
    if (
        mapping != (user_id, jti)
        or not user
        or not expires_at
        or _as_utc(expires_at) <= now
        or user.status != "active"
        or user.role != payload.get("role")
    ):
        raise ValueError("Refresh session revoked")
    user.sessions.pop(jti, None)
    return await issue_session(user)


async def logout(user_id: str, jti: str, all_sessions: bool = False, db: AsyncSession | None = None) -> None:
    now = _now()
    if db is not None:
        try:
            query = select(AuthSession).where(AuthSession.user_id == user_id)
            if not all_sessions:
                query = query.where(AuthSession.id == jti)
            result = await db.execute(query.with_for_update())
            sessions = result.scalars().all()
            for session in sessions:
                if session.revoked_at is None:
                    session.revoked_at = now
            await db.commit()
            audit("logout", user_id, all_sessions=all_sessions)
            return
        except SQLAlchemyError:
            await db.rollback()
            if not _development_mode():
                raise AuthStorageUnavailable from None
    if not _development_mode():
        raise AuthStorageUnavailable
    user = get_user(user_id)
    if user:
        if all_sessions:
            user.sessions.clear()
            for refresh_hash, (session_user_id, _) in list(REFRESH_SESSIONS.items()):
                if session_user_id == user.id:
                    REFRESH_SESSIONS.pop(refresh_hash, None)
        else:
            user.sessions.pop(jti, None)
            for refresh_hash, mapping in list(REFRESH_SESSIONS.items()):
                if mapping == (user_id, jti):
                    REFRESH_SESSIONS.pop(refresh_hash, None)
    audit("logout", user_id, all_sessions=all_sessions)


def has_permission(user: Account | str, permission: str) -> bool:
    role = user if isinstance(user, str) else user.role
    granted = ROLE_PERMISSIONS.get(_role_code(role), set())
    normalized = permission.replace(".", ":")
    return "*:*" in granted or permission in granted or normalized in granted
