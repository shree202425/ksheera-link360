from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.dependencies import check_database, get_db
from app.schemas.auth import LoginRequest, OTPRequest, RefreshRequest
from app.schemas.common import TokenResponse
from app.core.security import create_access_token, create_refresh_token
from app.api.v1.auth import router as auth_router
from app.api.v1.farmers import router as farmers_router
from app.api.v1.farmer_portal import router as farmer_portal_router
from app.api.v1.payments import router as payments_router, auxiliary_router as payment_auxiliary_router
from app.api.v1.store import router as store_router
from app.api.v1.appointments import router as appointments_router
from app.api.v1.animals import router as animals_router
from app.api.v1.breeding import router as breeding_router
from app.api.v1.insurance import router as insurance_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.admin_notifications import router as admin_notifications_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.translation import router as translation_router

router = APIRouter()

@router.get('/health', tags=['system'])
async def health(db: AsyncSession = Depends(get_db)):
    return {'status': 'ok', 'database': 'connected' if await check_database(db) else 'unavailable'}

router.include_router(auth_router)
router.include_router(farmers_router)
router.include_router(farmer_portal_router)
router.include_router(payments_router)
router.include_router(payment_auxiliary_router)
router.include_router(store_router)
router.include_router(appointments_router)
router.include_router(animals_router)
router.include_router(breeding_router)
router.include_router(insurance_router)
router.include_router(notifications_router)
router.include_router(admin_notifications_router)
router.include_router(analytics_router)
router.include_router(translation_router)

@router.get('/system/ping', tags=['system'])
async def ping():
    return {'message': 'KsheeraLink 360 API ready'}
