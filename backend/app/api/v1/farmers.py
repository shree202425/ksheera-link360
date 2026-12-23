from calendar import monthrange
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.dependencies.auth import get_current_active_user, require_permission, require_roles
from app.models.auth import AuthUser
from app.models.farmer_portal import FarmerProfileRecord
from app.schemas.farmer import (
    CollectionCreate,
    CollectionList,
    CollectionRecord,
    FarmerProfile,
    FarmerUpdate,
    Pagination,
    RateCreate,
    RateRecord,
    Summary,
)
from app.services.farmer_portal_service import farmer_portal_service
from app.services.milk_collection_service import DuplicateCollectionError, milk_collection_service
from app.services.business_services import milk_rate_service

router = APIRouter(tags=["Farmers", "Milk Collection", "Milk Rates", "Passbook", "Receipts", "Analytics"])


def farmer(user):
    return FarmerProfile(
        id=user["id"],
        farmer_id=f'F-{user["id"][:8]}',
        full_name=user.get("full_name") or user.get("identifier", "Farmer"),
        mobile_number=user.get("mobile_number") or "",
        email=user.get("email"),
        preferred_language=user.get("preferred_language") or "en",
        village=user.get("village"),
        status="active",
    )


@router.get("/farmers")
async def list_farmers(
    user=Depends(require_roles('society_admin', 'state_admin', 'super_admin')),
    db: AsyncSession = Depends(get_db),
):
    rows = await db.execute(
        select(AuthUser, FarmerProfileRecord)
        .join(FarmerProfileRecord, FarmerProfileRecord.user_id == AuthUser.id)
        .where(AuthUser.role == 'farmer', AuthUser.status == 'active')
        .order_by(AuthUser.full_name)
    )
    return [
        {
            'id': profile.farmer_id,
            'name': account.full_name,
            'village': profile.village or account.village or '',
            'taluk': profile.taluk or '',
            'district': profile.district or '',
            'society': profile.society_name,
            'status': account.status,
        }
        for account, profile in rows.all()
    ]

@router.get("/farmers/me", response_model=FarmerProfile)
async def my_profile(user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.profile(db, user)


@router.put("/farmers/me", response_model=FarmerProfile)
async def update_profile(payload: FarmerUpdate, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.update_profile(db, user, payload.model_dump(exclude_none=True))


@router.get("/farmers/me/milk-collections", response_model=CollectionList)
async def my_collections(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    date_from: date | None = None,
    date_to: date | None = None,
    shift: str | None = Query(default=None, pattern="^(morning|evening)$"),
    milk_type: str | None = Query(default=None, pattern="^(cow|buffalo)$"),
    search: str | None = Query(default=None, max_length=120),
    user=Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(422, "Start date must be on or before end date")
    data, total = await farmer_portal_service.list_collections(db, user["id"], page, page_size, date_from, date_to, shift, milk_type, search)
    return {
        "data": data,
        "pagination": Pagination(page=page, page_size=page_size, total=total, total_pages=(total + page_size - 1) // page_size),
    }


@router.post("/milk-collections", response_model=CollectionRecord, status_code=201)
async def create_collection(payload: CollectionCreate, user=Depends(require_permission("milk_collection.create"))):
    try:
        return milk_collection_service.create(payload, payload.farmer_id or user["id"])
    except DuplicateCollectionError as exc:
        raise HTTPException(409, str(exc)) from None


@router.get("/milk-collections", response_model=CollectionList)
async def collections(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    farmer_id: str | None = None,
    user=Depends(require_permission("milk_collection.read")),
):
    data, total = milk_collection_service.list(farmer_id, page, page_size)
    return {"data": data, "pagination": Pagination(page=page, page_size=page_size, total=total, total_pages=(total + page_size - 1) // page_size)}


@router.get("/farmers/me/milk-collections/daily-summary", response_model=Summary)
async def daily_summary(requested_date: date | None = None, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.collection_summary(db, user["id"], requested_date=requested_date)


@router.get("/farmers/me/milk-collections/monthly-summary", response_model=Summary)
async def monthly_summary(user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    today = date.today()
    date_from = today.replace(day=1)
    date_to = today.replace(day=monthrange(today.year, today.month)[1])
    return await farmer_portal_service.collection_summary(db, user["id"], date_from=date_from, date_to=date_to)


@router.get("/milk-rates/current", response_model=RateRecord | None)
async def current_rate(user=Depends(get_current_active_user)):
    return milk_rate_service.current()


@router.post("/milk-rates", response_model=RateRecord, status_code=201)
async def create_rate(payload: RateCreate, user=Depends(require_permission("milk_rate.manage"))):
    return milk_rate_service.create(payload)


@router.get("/passbook/history")
async def passbook_history(
    date_from: date | None = None,
    date_to: date | None = None,
    user=Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(422, "Start date must be on or before end date")
    return {"success": True, "data": await farmer_portal_service.passbook(db, user["id"], date_from, date_to)}


@router.get("/receipts/{receipt_id}")
async def receipt(receipt_id: str, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    value = await farmer_portal_service.receipt(db, user["id"], receipt_id)
    if not value:
        raise HTTPException(404, "Receipt not found")
    return {"success": True, "data": value, "demo": True}
