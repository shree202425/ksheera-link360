from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.farmer_portal import FarmerSettingsUpdate
from app.schemas.notification import (
    NotificationAnalytics,
    NotificationChannel,
    NotificationCreate,
    NotificationPreference,
    NotificationPreferenceUpdate,
    NotificationPriority,
    NotificationResponse,
    NotificationStatus,
    NotificationType,
    ReadStatus,
)
from app.services.farmer_portal_service import farmer_portal_service
from app.services.notification_service import notification_service

router = APIRouter(prefix="/notifications", tags=["Notifications", "Communication"])
FARMER_NOTIFICATION_TYPES = {
    "milk_collection": NotificationType.MILK_COLLECTION,
    "payments": NotificationType.PAYMENT,
    "veterinary": NotificationType.VETERINARY,
    "livestock_health": NotificationType.ANIMAL_HEALTH,
    "orders": NotificationType.ORDER,
    "coupons": NotificationType.COUPON,
    "news": NotificationType.SYSTEM,
    "schemes": NotificationType.SYSTEM,
}


def farmer_notification(item, user_id: str) -> NotificationResponse:
    route_by_category = {
        "milk_collection": "/portal/farmer/milk-collection",
        "payments": "/portal/farmer/payments",
        "veterinary": "/portal/farmer/appointments",
        "orders": "/portal/farmer/products",
        "coupons": "/portal/farmer/coupons",
    }
    return NotificationResponse(
        id=item.id,
        user_id=user_id,
        title=item.title,
        message=item.message,
        notification_type=FARMER_NOTIFICATION_TYPES.get(item.category, NotificationType.SYSTEM),
        channel=NotificationChannel.IN_APP,
        priority=NotificationPriority.NORMAL,
        related_entity_type=item.related_type,
        related_entity_id=item.related_id,
        action_url=route_by_category.get(item.category),
        status=NotificationStatus.DELIVERED,
        read_status=ReadStatus.READ if item.is_read else ReadStatus.UNREAD,
        created_at=item.created_at,
        sent_at=item.created_at,
        failure_reason=None,
        attempts=0,
        language="en",
    )


def farmer_preferences(user_id: str, settings: dict) -> NotificationPreference:
    categories = settings["notification_preferences"]
    return NotificationPreference(
        user_id=user_id,
        in_app=True,
        email=False,
        sms=False,
        push=False,
        categories=categories,
    )


def owned(item, user):
    if item.user_id != user["id"] and user["role"] not in ("super_admin", "state_admin", "society_admin"):
        raise HTTPException(404, "Notification not found")
    return item


@router.get("", response_model=list[NotificationResponse])
async def list_notifications(
    user=Depends(get_current_active_user),
    read: ReadStatus | None = None,
    notification_type: NotificationType | None = None,
    priority: NotificationPriority | None = None,
    search: str | None = None,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    if user["role"] == "farmer":
        category = next((key for key, value in FARMER_NOTIFICATION_TYPES.items() if value == notification_type), None)
        values = await farmer_portal_service.notifications(db, user["id"], category, read == ReadStatus.READ if read is not None else None, search)
        return [farmer_notification(item, user["id"]) for item in values[offset:offset + limit]]
    values = [x for x in notification_service.items.values() if x.user_id == user["id"]]
    if read:
        values = [x for x in values if x.read_status == read]
    if notification_type:
        values = [x for x in values if x.notification_type == notification_type]
    if priority:
        values = [x for x in values if x.priority == priority]
    if search:
        values = [x for x in values if search.lower() in f"{x.title} {x.message}".lower()]
    return sorted(values, key=lambda x: x.created_at, reverse=True)[offset:offset + limit]


@router.get("/unread-count")
async def unread_count(user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        values = await farmer_portal_service.notifications(db, user["id"], read=False)
        return {"count": len(values)}
    return {"count": sum(x.user_id == user["id"] and x.read_status == ReadStatus.UNREAD for x in notification_service.items.values())}


@router.get("/analytics", response_model=NotificationAnalytics, dependencies=[Depends(require_roles("society_admin", "state_admin", "super_admin"))])
async def analytics():
    values = list(notification_service.items.values())
    count = lambda pred: sum(pred(x) for x in values)
    return NotificationAnalytics(total=len(values), sent=count(lambda x: x.status == NotificationStatus.SENT), delivered=count(lambda x: x.status == NotificationStatus.DELIVERED), failed=count(lambda x: x.status == NotificationStatus.FAILED), unread=count(lambda x: x.read_status == ReadStatus.UNREAD), by_channel={c.value: count(lambda x, c=c: x.channel == c) for c in NotificationChannel}, by_type={t.value: count(lambda x, t=t: x.notification_type == t) for t in NotificationType}, by_date=[])


@router.get("/preferences", response_model=NotificationPreference)
async def preferences(user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        return farmer_preferences(user["id"], await farmer_portal_service.settings_data(db, user))
    return notification_service.preference(user["id"])


@router.put("/preferences", response_model=NotificationPreference)
async def update_preferences(payload: NotificationPreferenceUpdate, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        changes = payload.categories or {}
        if payload.in_app is False:
            changes = {key: False for key in FARMER_NOTIFICATION_TYPES}
        settings_update = FarmerSettingsUpdate(
            notification_preferences=changes or None,
            ui_preferences={"language": payload.language} if payload.language else None,
        )
        saved = await farmer_portal_service.update_settings(db, user, settings_update)
        return farmer_preferences(user["id"], saved)
    return notification_service.update_preference(user["id"], payload)


@router.get("/{notification_id}", response_model=NotificationResponse)
async def get_notification(notification_id: str, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        item = await farmer_portal_service.notification_by_id(db, user["id"], notification_id)
        if not item:
            raise HTTPException(404, "Notification not found")
        return farmer_notification(item, user["id"])
    item = notification_service.items.get(notification_id)
    return owned(item, user) if item else (_ for _ in ()).throw(HTTPException(404, "Notification not found"))


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
async def mark_read(notification_id: str, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        try:
            item = await farmer_portal_service.mark_notification_read(db, user["id"], notification_id)
            return farmer_notification(item, user["id"])
        except LookupError:
            raise HTTPException(404, "Notification not found") from None
    item = await get_notification(notification_id, user, db)
    item.read_status = ReadStatus.READ
    return item


@router.patch("/read-all")
async def read_all(user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        return {"updated": await farmer_portal_service.mark_all_notifications_read(db, user["id"])}
    changed = 0
    for item in notification_service.items.values():
        if item.user_id == user["id"] and item.read_status == ReadStatus.UNREAD:
            item.read_status = ReadStatus.READ
            changed += 1
    return {"updated": changed}


@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user["role"] == "farmer":
        if not await farmer_portal_service.delete_notification(db, user["id"], notification_id):
            raise HTTPException(404, "Notification not found")
        return {"deleted": True}
    await get_notification(notification_id, user, db)
    del notification_service.items[notification_id]
    return {"deleted": True}
