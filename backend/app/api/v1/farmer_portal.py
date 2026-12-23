from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.dependencies.auth import require_roles
from app.schemas.farmer import CollectionCreate, CollectionRecord
from app.schemas.farmer_portal import (
    CartUpdate,
    ChatRequest,
    FarmerOrderCreate,
    FarmerSettingsUpdate,
    FeatureFeedbackCreate,
    SupportTicketCreate,
)
from app.services.farmer_portal_service import _collection_dict, farmer_portal_service

router = APIRouter(tags=["Farmer Portal"])
farmer_access = require_roles("farmer")


def _not_found(message: str):
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=message)


def _bad_request(exc: ValueError):
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))


@router.get("/farmers/me/workspace")
async def workspace(user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    try:
        return await farmer_portal_service.workspace(db, user)
    except Exception as exc:
        if exc.__class__.__name__ in {"ProgrammingError", "OperationalError", "UndefinedTableError"}:
            raise HTTPException(status_code=503, detail="Farmer demo database is not migrated or seeded") from None
        raise


@router.get("/farmers/me/dashboard")
async def dashboard(user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.dashboard(db, user)


@router.get("/farmers/me/milk-collections/calendar")
async def collection_calendar(
    month: str = Query(..., pattern=r"^\d{4}-\d{2}$"),
    selected_date: date | None = Query(default=None),
    shift: str | None = Query(default=None),
    user=Depends(farmer_access),
    db: AsyncSession = Depends(get_db),
):
    try:
        month_start = date.fromisoformat(f"{month}-01")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Month must use YYYY-MM format") from exc
    if month_start.month == 12:
        next_month = date(month_start.year + 1, 1, 1)
    else:
        next_month = date(month_start.year, month_start.month + 1, 1)
    month_end = next_month - timedelta(days=1)
    if selected_date and not month_start <= selected_date <= month_end:
        raise HTTPException(status_code=422, detail="Selected date must belong to the requested month")
    rows, total = await farmer_portal_service.list_collections(
        db, user["id"], page=1, page_size=100, date_from=month_start, date_to=month_end, shift=shift
    )
    summary = await farmer_portal_service.collection_summary(
        db, user["id"], requested_date=selected_date, shift=shift
    )
    return {
        "month": month,
        "date_from": month_start.isoformat(),
        "date_to": month_end.isoformat(),
        "total": total,
        "records": [_collection_dict(row) for row in rows],
        "selected_date": selected_date.isoformat() if selected_date else None,
        "selected_records": [_collection_dict(row) for row in rows if selected_date and row.collection_date == selected_date],
        "summary": summary,
    }


@router.post("/farmers/me/milk-collections", response_model=CollectionRecord, status_code=status.HTTP_201_CREATED)
async def create_demo_collection(payload: CollectionCreate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    try:
        return await farmer_portal_service.create_collection(db, user, payload)
    except ValueError as exc:
        _bad_request(exc)


@router.get("/farmers/me/reports")
async def reports(
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    milk_type: str | None = Query(default=None),
    shift: str | None = Query(default=None),
    user=Depends(farmer_access),
    db: AsyncSession = Depends(get_db),
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(status_code=422, detail="Start date must be on or before end date")
    return await farmer_portal_service.reports(db, user["id"], date_from, date_to, milk_type, shift)


@router.get("/farmers/me/settings")
async def farmer_settings(user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.settings_data(db, user)


@router.put("/farmers/me/settings")
async def update_farmer_settings(payload: FarmerSettingsUpdate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.update_settings(db, user, payload)


@router.get("/farmers/me/cart")
async def cart(user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.cart(db, user["id"])


@router.put("/farmers/me/cart")
async def update_cart(payload: CartUpdate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    try:
        return await farmer_portal_service.update_cart(db, user["id"], [item.model_dump() for item in payload.items])
    except ValueError as exc:
        _bad_request(exc)


@router.post("/farmers/me/orders/preview")
async def checkout_preview(payload: FarmerOrderCreate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.checkout_preview(db, user["id"], payload.coupon_code)


@router.get("/farmers/me/orders")
async def orders(user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.orders(db, user["id"])


@router.post("/farmers/me/orders", status_code=status.HTTP_201_CREATED)
async def create_order(payload: FarmerOrderCreate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    try:
        return await farmer_portal_service.checkout(db, user["id"], payload)
    except ValueError as exc:
        _bad_request(exc)


@router.patch("/farmers/me/orders/{order_id}/cancel")
async def cancel_order(order_id: str, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    try:
        return await farmer_portal_service.cancel_order(db, user["id"], order_id)
    except LookupError as exc:
        _not_found(str(exc))
    except ValueError as exc:
        _bad_request(exc)


@router.get("/farmers/me/support-tickets")
async def support_tickets(user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    rows = await farmer_portal_service.support_tickets(db, user["id"])
    return [{"id": row.id, "reference": row.reference, "category": row.category, "subject": row.subject, "description": row.description, "status": row.status, "created_at": row.created_at.isoformat()} for row in rows]


@router.post("/farmers/me/support-tickets", status_code=status.HTTP_201_CREATED)
async def create_support_ticket(payload: SupportTicketCreate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    item = await farmer_portal_service.create_support_ticket(db, user["id"], payload)
    return {"id": item.id, "reference": item.reference, "category": item.category, "subject": item.subject, "description": item.description, "status": item.status, "created_at": item.created_at.isoformat()}


@router.get("/farmers/me/news")
async def news(search: str | None = None, category: str | None = None, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.news(db, search, category)


@router.get("/farmers/me/schemes")
async def schemes(search: str | None = None, category: str | None = None, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.schemes(db, search, category)


@router.post("/farmers/me/assistant")
async def ask_farmer_assistant(payload: ChatRequest, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    return await farmer_portal_service.ask(db, user, payload.message, payload.conversation_id)


@router.post("/farmers/me/feature-feedback", status_code=status.HTTP_201_CREATED)
async def create_feature_feedback(payload: FeatureFeedbackCreate, user=Depends(farmer_access), db: AsyncSession = Depends(get_db)):
    item = await farmer_portal_service.feedback(db, user["id"], payload.feature_name, payload.message)
    return {"id": item.id, "feature_name": item.feature_name, "message": item.message, "status": item.status, "created_at": item.created_at.isoformat()}
