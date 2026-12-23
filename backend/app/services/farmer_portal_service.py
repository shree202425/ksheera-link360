from __future__ import annotations

from calendar import monthrange
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.demo import demo_milk_rate
from app.models.auth import AuthUser
from app.models.farmer_portal import (
    FarmerAppointmentRecord,
    FarmerCartItemRecord,
    FarmerChatMessageRecord,
    FarmerCollectionRecord,
    FarmerCouponRecord,
    FarmerFeedbackRecord,
    FarmerLedgerEntry,
    FarmerLivestockRecord,
    FarmerNewsRecord,
    FarmerNotificationRecord,
    FarmerOrderItemRecord,
    FarmerOrderRecord,
    FarmerPaymentRecord,
    FarmerProductRecord,
    FarmerProfileRecord,
    FarmerSchemeRecord,
    FarmerSettingsRecord,
    FarmerSupportTicketRecord,
)
from app.schemas.farmer import CollectionCreate
from app.schemas.farmer_portal import (
    FarmerAppointmentCreate,
    FarmerOrderCreate,
    FarmerSettingsUpdate,
    SupportTicketCreate,
)

CENT = Decimal("0.01")
DEFAULT_NOTIFICATION_PREFERENCES = {
    "milk_collection": True,
    "payments": True,
    "veterinary": True,
    "livestock_health": True,
    "orders": True,
    "coupons": True,
    "news": True,
    "schemes": True,
}
DEFAULT_UI_PREFERENCES = {"theme": "system", "font_size": "normal", "contrast": "standard", "language": "en"}
DEFAULT_LIVESTOCK_PREFERENCES = {
    "vaccination_reminders": True,
    "appointment_reminders": True,
    "pregnancy_reminders": True,
    "calving_reminders": True,
    "insurance_reminders": True,
}
DEFAULT_BANK_DETAILS = {
    "bank_name": "KsheeraLink Demo Cooperative Bank",
    "account_holder": "Ramesh Kumar",
    "account_last4": "0426",
    "ifsc": "KLMF0000000",
    "verification_status": "not_verified",
    "change_request_status": "none",
    "demo_account": True,
}


def money(value: Decimal | int | float | str) -> Decimal:
    return Decimal(str(value)).quantize(CENT, rounding=ROUND_HALF_UP)


def decimal_text(value: Decimal | int | float | str | None) -> str:
    return format(Decimal(str(value or 0)), "f")


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _new_id() -> str:
    return str(uuid4())


def _collection_dict(item: FarmerCollectionRecord) -> dict:
    return {
        "id": item.id,
        "farmer_id": item.farmer_id,
        "collection_number": item.collection_number,
        "receipt_id": item.receipt_id,
        "sample_number": item.sample_number,
        "collection_center_id": item.collection_center_id,
        "collection_center": item.collection_center,
        "collected_at": item.collected_at.isoformat(),
        "collection_date": item.collection_date.isoformat(),
        "session": item.session,
        "milk_type": item.milk_type,
        "quantity_litres": decimal_text(item.quantity_litres),
        "fat_percent": decimal_text(item.fat_percent),
        "snf_percent": decimal_text(item.snf_percent),
        "clr": decimal_text(item.clr),
        "rate_per_litre": decimal_text(item.rate_per_litre),
        "total_amount": decimal_text(item.total_amount),
        "collection_mode": item.collection_mode,
        "edited": item.edited,
        "status": item.status,
    }


def _payment_dict(item: FarmerPaymentRecord) -> dict:
    return {
        "id": item.id,
        "farmer_id": item.farmer_id,
        "payment_reference": item.payment_reference,
        "period_start": item.period_start.isoformat(),
        "period_end": item.period_end.isoformat(),
        "gross_earnings": decimal_text(item.gross_earnings),
        "total_deductions": decimal_text(item.total_deductions),
        "net_payable": decimal_text(item.net_payable),
        "status": item.status,
        "payment_method": item.payment_method,
        "simulated": item.simulated,
        "settlement_date": item.settlement_date.isoformat() if item.settlement_date else None,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


def _product_dict(item: FarmerProductRecord) -> dict:
    return {
        "id": item.id,
        "sku": item.sku,
        "name": item.name,
        "category": item.category,
        "description": item.description,
        "image_url": item.image_url,
        "price": decimal_text(item.price),
        "stock": item.stock,
        "unit": item.unit,
        "status": item.status,
    }


def _coupon_dict(item: FarmerCouponRecord) -> dict:
    today = date.today()
    status = item.status
    if item.ends_on < today and status == "active":
        status = "expired"
    if item.usage_limit is not None and item.redeemed_count >= item.usage_limit and status == "active":
        status = "used"
    return {
        "id": item.id,
        "code": item.code,
        "description": item.description,
        "discount_type": item.discount_type,
        "discount_value": decimal_text(item.discount_value),
        "minimum_order": decimal_text(item.minimum_order),
        "starts_on": item.starts_on.isoformat(),
        "ends_on": item.ends_on.isoformat(),
        "usage_limit": item.usage_limit,
        "redeemed_count": item.redeemed_count,
        "status": status,
        "demo_content": True,
    }


def _appointment_dict(item: FarmerAppointmentRecord) -> dict:
    return {
        "id": item.id,
        "livestock_id": item.livestock_id,
        "livestock_tag": item.livestock_tag,
        "livestock_name": item.livestock_name,
        "appointment_type": item.appointment_type,
        "appointment_date": item.appointment_date.isoformat(),
        "start_time": item.start_time.isoformat(timespec="minutes"),
        "issue_description": item.issue_description,
        "doctor_name": item.doctor_name,
        "status": item.status,
        "created_at": item.created_at.isoformat() if item.created_at else None,
    }


def _notification_dict(item: FarmerNotificationRecord) -> dict:
    return {
        "id": item.id,
        "category": item.category,
        "title": item.title,
        "message": item.message,
        "related_type": item.related_type,
        "related_id": item.related_id,
        "is_read": item.is_read,
        "created_at": item.created_at.isoformat() if item.created_at else None,
        "channel": "in_app",
        "delivery_claim": "In-app only; no external message was sent.",
    }


class FarmerPortalService:
    async def _settings(self, db: AsyncSession, farmer_id: str) -> FarmerSettingsRecord | None:
        return await db.get(FarmerSettingsRecord, farmer_id)

    def _settings_dict(self, item: FarmerSettingsRecord | None, full_name: str) -> dict:
        bank = dict(DEFAULT_BANK_DETAILS)
        bank["account_holder"] = full_name or bank["account_holder"]
        if item:
            bank.update(item.bank_details or {})
        return {
            "notification_preferences": {**DEFAULT_NOTIFICATION_PREFERENCES, **(item.notification_preferences or {})} if item else dict(DEFAULT_NOTIFICATION_PREFERENCES),
            "ui_preferences": {**DEFAULT_UI_PREFERENCES, **(item.ui_preferences or {})} if item else dict(DEFAULT_UI_PREFERENCES),
            "livestock_preferences": {**DEFAULT_LIVESTOCK_PREFERENCES, **(item.livestock_preferences or {})} if item else dict(DEFAULT_LIVESTOCK_PREFERENCES),
            "bank_details": bank,
        }

    async def profile(self, db: AsyncSession, user: dict) -> dict:
        farmer_id = user["id"]
        profile = await db.get(FarmerProfileRecord, farmer_id)
        return {
            "id": farmer_id,
            "farmer_id": profile.farmer_id if profile else user.get("identifier", f"KL-FAR-{farmer_id[:8]}"),
            "full_name": user.get("full_name") or "Farmer",
            "mobile_number": user.get("mobile_number") or "",
            "email": user.get("email"),
            "village": profile.village if profile else user.get("village"),
            "taluk": profile.taluk if profile else None,
            "district": profile.district if profile else None,
            "society_id": profile.society_id if profile else None,
            "society": profile.society_name if profile else "Demo dairy society",
            "collection_center_id": profile.collection_center_id if profile else "DEMO-CENTER-169",
            "collection_center": profile.collection_center if profile else "Demo collection center",
            "address": user.get("address"),
            "preferred_language": user.get("preferred_language") or "en",
            "status": user.get("status", "active"),
            "demo_account": True,
        }

    async def update_profile(self, db: AsyncSession, user: dict, changes: dict) -> dict:
        farmer_id = user["id"]
        account = await db.get(AuthUser, farmer_id)
        profile = await db.get(FarmerProfileRecord, farmer_id)
        if not profile:
            profile = FarmerProfileRecord(
                user_id=farmer_id,
                farmer_id=user.get("identifier", f"KL-FAR-{farmer_id[:8]}"),
                society_id="DEMO-SOCIETY-169",
                society_name="Mysuru Demo Milk Society",
                collection_center_id="DEMO-CENTER-169",
                collection_center="Narasipura Demo Collection Center",
            )
            db.add(profile)
        profile_fields = {"village", "taluk", "district"}
        for name, value in changes.items():
            if value is None:
                continue
            normalized = " ".join(value.split()) if isinstance(value, str) else value
            if name in profile_fields:
                setattr(profile, name, normalized)
            elif account is not None and name in {"full_name", "email", "preferred_language", "address"}:
                setattr(account, name, normalized)
        await db.commit()
        updated_user = {**user, **{key: value for key, value in changes.items() if value is not None}}
        return await self.profile(db, updated_user)

    async def _add_notification(
        self,
        db: AsyncSession,
        farmer_id: str,
        category: str,
        title: str,
        message: str,
        related_type: str | None = None,
        related_id: str | None = None,
    ) -> FarmerNotificationRecord | None:
        prefs = await self._settings(db, farmer_id)
        configured = {**DEFAULT_NOTIFICATION_PREFERENCES, **(prefs.notification_preferences or {})} if prefs else DEFAULT_NOTIFICATION_PREFERENCES
        if not configured.get(category, True):
            return None
        item = FarmerNotificationRecord(
            id=_new_id(),
            farmer_id=farmer_id,
            category=category,
            title=title,
            message=message,
            related_type=related_type,
            related_id=related_id,
        )
        db.add(item)
        return item

    async def list_collections(
        self,
        db: AsyncSession,
        farmer_id: str,
        page: int = 1,
        page_size: int = 20,
        date_from: date | None = None,
        date_to: date | None = None,
        shift: str | None = None,
        milk_type: str | None = None,
        search: str | None = None,
    ) -> tuple[list[FarmerCollectionRecord], int]:
        query = select(FarmerCollectionRecord).where(FarmerCollectionRecord.farmer_id == farmer_id)
        if date_from:
            query = query.where(FarmerCollectionRecord.collection_date >= date_from)
        if date_to:
            query = query.where(FarmerCollectionRecord.collection_date <= date_to)
        if shift in {"morning", "evening"}:
            query = query.where(FarmerCollectionRecord.session == shift)
        if milk_type in {"cow", "buffalo"}:
            query = query.where(FarmerCollectionRecord.milk_type == milk_type)
        if search:
            term = f"%{search.strip()}%"
            query = query.where(or_(FarmerCollectionRecord.collection_number.ilike(term), FarmerCollectionRecord.collection_center.ilike(term), FarmerCollectionRecord.receipt_id.ilike(term)))
        total = await db.scalar(select(func.count()).select_from(query.subquery())) or 0
        start = (page - 1) * page_size
        rows = (await db.execute(
            query.order_by(FarmerCollectionRecord.collected_at.desc()).offset(start).limit(page_size)
        )).scalars().all()
        return rows, total

    async def create_collection(self, db: AsyncSession, user: dict, item: CollectionCreate) -> FarmerCollectionRecord:
        farmer_id = user["id"]
        profile = await db.get(FarmerProfileRecord, farmer_id)
        center_id = profile.collection_center_id if profile else "DEMO-CENTER-169"
        center_name = profile.collection_center if profile else "Demo collection center"
        collection_date = item.collected_at.date()
        if collection_date > date.today():
            raise ValueError("Future-dated demo collections are not allowed")
        if item.session not in {"morning", "evening"}:
            raise ValueError("Shift must be morning or evening")
        duplicate = await db.execute(
            select(FarmerCollectionRecord.id).where(
                FarmerCollectionRecord.farmer_id == farmer_id,
                FarmerCollectionRecord.collection_center_id == center_id,
                FarmerCollectionRecord.collection_date == collection_date,
                FarmerCollectionRecord.session == item.session,
            )
        )
        if duplicate.scalar_one_or_none():
            raise ValueError("A collection for this shift is already recorded")
        rate = demo_milk_rate(item.fat_percent, item.snf_percent, collection_date)
        total = money(item.quantity_litres * rate)
        now = _now()
        record_id = _new_id()
        item_count_result = await db.execute(select(FarmerCollectionRecord.id).where(FarmerCollectionRecord.farmer_id == farmer_id))
        count = len(item_count_result.scalars().all()) + 1
        record = FarmerCollectionRecord(
            id=record_id,
            farmer_id=farmer_id,
            collection_number=f"COL-{collection_date:%Y%m%d}-{count:05d}",
            receipt_id=f"RCP-{record_id[:12].upper()}",
            sample_number=(count * 13) % 59 + 1,
            collection_center_id=center_id,
            collection_center=center_name,
            collected_at=item.collected_at,
            collection_date=collection_date,
            session=item.session,
            milk_type=item.milk_type,
            quantity_litres=item.quantity_litres,
            fat_percent=item.fat_percent,
            snf_percent=item.snf_percent,
            clr=item.clr,
            rate_per_litre=rate,
            total_amount=total,
            collection_mode="manual",
            edited=False,
            status="recorded",
        )
        db.add(record)
        db.add(FarmerLedgerEntry(
            id=_new_id(),
            farmer_id=farmer_id,
            transaction_type="milk_collection",
            direction="credit",
            amount=total,
            description=f"Milk collection credit · {item.session.title()} {collection_date:%d %b %Y}",
            reference_number=f"COL:{record_id}",
            occurred_at=item.collected_at,
        ))
        await self._add_notification(db, farmer_id, "milk_collection", "Milk collection recorded", f"{item.quantity_litres} L recorded for {item.session} shift. Amounts are simulated.", "collection", record_id)
        try:
            await db.commit()
        except IntegrityError:
            await db.rollback()
            raise ValueError("A collection for this shift is already recorded") from None
        await db.refresh(record)
        return record

    async def collection_summary(
        self,
        db: AsyncSession,
        farmer_id: str,
        requested_date: date | None = None,
        date_from: date | None = None,
        date_to: date | None = None,
        shift: str | None = None,
    ) -> dict:
        query = select(FarmerCollectionRecord).where(FarmerCollectionRecord.farmer_id == farmer_id)
        if shift in {"morning", "evening"}:
            query = query.where(FarmerCollectionRecord.session == shift)
        if requested_date:
            query = query.where(FarmerCollectionRecord.collection_date == requested_date)
        if date_from:
            query = query.where(FarmerCollectionRecord.collection_date >= date_from)
        if date_to:
            query = query.where(FarmerCollectionRecord.collection_date <= date_to)
        values = (await db.execute(query)).scalars().all()
        morning = [row for row in values if row.session == "morning"]
        evening = [row for row in values if row.session == "evening"]
        total_quantity = sum((Decimal(row.quantity_litres) for row in values), Decimal(0))
        total_amount = sum((Decimal(row.total_amount) for row in values), Decimal(0))
        return {
            "date": requested_date.isoformat() if requested_date else None,
            "morning_quantity": decimal_text(sum((Decimal(row.quantity_litres) for row in morning), Decimal(0))),
            "evening_quantity": decimal_text(sum((Decimal(row.quantity_litres) for row in evening), Decimal(0))),
            "total_quantity": decimal_text(total_quantity),
            "morning_amount": decimal_text(sum((Decimal(row.total_amount) for row in morning), Decimal(0))),
            "evening_amount": decimal_text(sum((Decimal(row.total_amount) for row in evening), Decimal(0))),
            "total_amount": decimal_text(total_amount),
            "average_fat": decimal_text(sum((Decimal(row.fat_percent) for row in values), Decimal(0)) / len(values) if values else Decimal(0)),
            "average_snf": decimal_text(sum((Decimal(row.snf_percent) for row in values), Decimal(0)) / len(values) if values else Decimal(0)),
        }

    async def passbook(self, db: AsyncSession, farmer_id: str, date_from: date | None = None, date_to: date | None = None) -> dict:
        query = select(FarmerLedgerEntry).where(FarmerLedgerEntry.farmer_id == farmer_id)
        opening_balance = Decimal(0)
        start_at = datetime.combine(date_from, time.min, tzinfo=timezone.utc) if date_from else None
        if start_at:
            prior_rows = (await db.execute(
                select(FarmerLedgerEntry).where(
                    FarmerLedgerEntry.farmer_id == farmer_id,
                    FarmerLedgerEntry.occurred_at < start_at,
                )
            )).scalars().all()
            opening_balance = sum(
                (Decimal(row.amount) if row.direction == "credit" else -Decimal(row.amount) for row in prior_rows),
                Decimal(0),
            )
            query = query.where(FarmerLedgerEntry.occurred_at >= start_at)
        if date_to:
            end_at = datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=timezone.utc)
            query = query.where(FarmerLedgerEntry.occurred_at < end_at)
        rows = (await db.execute(query.order_by(FarmerLedgerEntry.occurred_at, FarmerLedgerEntry.id))).scalars().all()
        balance = opening_balance
        entries = []
        for row in rows:
            amount = Decimal(row.amount)
            balance += amount if row.direction == "credit" else -amount
            entries.append({
                "id": row.id,
                "date": row.occurred_at.isoformat(),
                "type": row.transaction_type,
                "direction": row.direction,
                "description": row.description,
                "reference_number": row.reference_number,
                "amount": decimal_text(amount),
                "balance_after": format(money(balance), "f"),
            })
        return {"opening_balance": format(money(opening_balance), "f"), "closing_balance": format(money(balance), "f"), "entries": entries}

    async def receipt(self, db: AsyncSession, farmer_id: str, receipt_id: str) -> dict | None:
        result = await db.execute(
            select(FarmerCollectionRecord).where(
                FarmerCollectionRecord.farmer_id == farmer_id,
                or_(FarmerCollectionRecord.receipt_id == receipt_id, FarmerCollectionRecord.id == receipt_id),
            )
        )
        item = result.scalar_one_or_none()
        return _collection_dict(item) if item else None

    async def list_payments(self, db: AsyncSession, farmer_id: str, status: str | None = None) -> list[FarmerPaymentRecord]:
        query = select(FarmerPaymentRecord).where(FarmerPaymentRecord.farmer_id == farmer_id)
        if status:
            query = query.where(FarmerPaymentRecord.status == status)
        result = await db.execute(query.order_by(FarmerPaymentRecord.period_end.desc()))
        return list(result.scalars().all())

    async def payment(self, db: AsyncSession, farmer_id: str, payment_id: str) -> FarmerPaymentRecord | None:
        result = await db.execute(select(FarmerPaymentRecord).where(FarmerPaymentRecord.id == payment_id, FarmerPaymentRecord.farmer_id == farmer_id))
        return result.scalar_one_or_none()

    async def payment_receipt(self, db: AsyncSession, farmer_id: str, payment_id: str, farmer_name: str, society: str) -> dict | None:
        item = await self.payment(db, farmer_id, payment_id)
        if not item:
            return None
        collections = (await db.execute(select(FarmerCollectionRecord).where(
            FarmerCollectionRecord.farmer_id == farmer_id,
            FarmerCollectionRecord.collection_date >= item.period_start,
            FarmerCollectionRecord.collection_date <= item.period_end,
        ))).scalars().all()
        return {
            "farmer_id": farmer_id,
            "farmer_name": farmer_name,
            "payment_period": f"{item.period_start.isoformat()} to {item.period_end.isoformat()}",
            "total_milk_quantity": decimal_text(sum((Decimal(row.quantity_litres) for row in collections), Decimal(0))),
            "gross_earnings": decimal_text(item.gross_earnings),
            "deductions": [],
            "total_deductions": decimal_text(item.total_deductions),
            "net_payable": decimal_text(item.net_payable),
            "settlement_date": item.settlement_date.isoformat() if item.settlement_date else None,
            "payment_reference": item.payment_reference,
            "status": item.status,
            "dairy_society": society,
            "simulated": True,
        }

    async def complete_simulated_payment(self, db: AsyncSession, farmer_id: str, payment_id: str) -> FarmerPaymentRecord:
        if settings.environment.lower() not in {"development", "test"}:
            raise ValueError("Simulated payment actions are disabled outside development")
        item = await self.payment(db, farmer_id, payment_id)
        if not item:
            raise LookupError("Payment not found")
        if item.status != "pending":
            raise ValueError("Only pending demo payments can be completed")
        item.status = "completed"
        item.settlement_date = _now()
        if item.net_payable > 0:
            db.add(FarmerLedgerEntry(
                id=_new_id(),
                farmer_id=farmer_id,
                transaction_type="payment",
                direction="debit",
                amount=item.net_payable,
                description="Simulated milk payment settlement",
                reference_number=f"PAY:{item.id}",
                occurred_at=item.settlement_date,
            ))
        if item.total_deductions > 0:
            db.add(FarmerLedgerEntry(
                id=_new_id(),
                farmer_id=farmer_id,
                transaction_type="deduction",
                direction="debit",
                amount=item.total_deductions,
                description="Simulated payment deductions",
                reference_number=f"DED:{item.id}",
                occurred_at=item.settlement_date,
            ))
        await self._add_notification(db, farmer_id, "payments", "Demo payment completed", f"{item.payment_reference} was marked completed in the demo. No bank transfer was made.", "payment", item.id)
        await db.commit()
        await db.refresh(item)
        return item

    async def list_products(self, db: AsyncSession, search: str | None = None, category: str | None = None) -> list[FarmerProductRecord]:
        query = select(FarmerProductRecord).where(FarmerProductRecord.status == "active")
        if search:
            term = f"%{search.strip()}%"
            query = query.where(or_(FarmerProductRecord.name.ilike(term), FarmerProductRecord.sku.ilike(term), FarmerProductRecord.description.ilike(term)))
        if category:
            query = query.where(FarmerProductRecord.category == category)
        return list((await db.execute(query.order_by(FarmerProductRecord.category, FarmerProductRecord.name))).scalars().all())

    async def coupons(self, db: AsyncSession) -> list[FarmerCouponRecord]:
        return list((await db.execute(select(FarmerCouponRecord).order_by(FarmerCouponRecord.ends_on))).scalars().all())

    async def cart(self, db: AsyncSession, farmer_id: str) -> dict:
        rows = (await db.execute(select(FarmerCartItemRecord).where(FarmerCartItemRecord.farmer_id == farmer_id))).scalars().all()
        product_ids = [item.product_id for item in rows]
        products = {}
        if product_ids:
            products = {item.id: item for item in (await db.execute(select(FarmerProductRecord).where(FarmerProductRecord.id.in_(product_ids)))).scalars().all()}
        items = []
        subtotal = Decimal(0)
        for row in rows:
            product = products.get(row.product_id)
            if not product:
                continue
            amount = money(Decimal(product.price) * row.quantity)
            subtotal += amount
            items.append({"id": row.id, "product_id": row.product_id, "product_name": product.name, "quantity": row.quantity, "unit_price": decimal_text(product.price), "amount": decimal_text(amount), "stock": product.stock})
        return {"items": items, "subtotal": decimal_text(subtotal), "item_count": sum(item["quantity"] for item in items)}

    async def update_cart(self, db: AsyncSession, farmer_id: str, items: list[dict]) -> dict:
        totals: dict[str, int] = {}
        for item in items:
            totals[item["product_id"]] = totals.get(item["product_id"], 0) + item["quantity"]
        if any(quantity > 99 for quantity in totals.values()):
            raise ValueError("Cart quantity cannot exceed 99 per product")
        existing = (await db.execute(select(FarmerCartItemRecord).where(FarmerCartItemRecord.farmer_id == farmer_id))).scalars().all()
        for row in existing:
            await db.delete(row)
        if totals:
            products = {item.id: item for item in (await db.execute(select(FarmerProductRecord).where(FarmerProductRecord.id.in_(list(totals))))).scalars().all()}
            if len(products) != len(totals):
                raise ValueError("One or more products are unavailable")
            for product_id, quantity in totals.items():
                product = products[product_id]
                if product.status != "active" or product.stock < quantity:
                    raise ValueError(f"Insufficient stock for {product.name}")
                db.add(FarmerCartItemRecord(id=_new_id(), farmer_id=farmer_id, product_id=product_id, quantity=quantity))
        await db.commit()
        return await self.cart(db, farmer_id)

    async def orders(self, db: AsyncSession, farmer_id: str) -> list[dict]:
        order_rows = (await db.execute(select(FarmerOrderRecord).where(FarmerOrderRecord.farmer_id == farmer_id).order_by(FarmerOrderRecord.created_at.desc()))).scalars().all()
        result = []
        for order in order_rows:
            lines = (await db.execute(select(FarmerOrderItemRecord).where(FarmerOrderItemRecord.order_id == order.id))).scalars().all()
            result.append({
                "id": order.id,
                "order_number": order.order_number,
                "coupon_code": order.coupon_code,
                "subtotal": decimal_text(order.subtotal),
                "discount": decimal_text(order.discount),
                "tax": decimal_text(order.tax),
                "total": decimal_text(order.total),
                "status": order.status,
                "payment_status": order.payment_status,
                "simulated": order.simulated,
                "created_at": order.created_at.isoformat() if order.created_at else None,
                "items": [{"product_id": line.product_id, "product_name": line.product_name, "quantity": line.quantity, "unit_price": decimal_text(line.unit_price), "amount": decimal_text(line.amount)} for line in lines],
            })
        return result

    async def checkout_preview(self, db: AsyncSession, farmer_id: str, coupon_code: str | None = None) -> dict:
        cart = await self.cart(db, farmer_id)
        subtotal = Decimal(cart["subtotal"])
        discount = Decimal(0)
        if coupon_code:
            coupon = (await db.execute(select(FarmerCouponRecord).where(FarmerCouponRecord.code == coupon_code.strip().upper()))).scalar_one_or_none()
            today = date.today()
            if not coupon or coupon.status != "active" or coupon.starts_on > today or coupon.ends_on < today:
                raise ValueError("Coupon is not valid today")
            if coupon.usage_limit is not None and coupon.redeemed_count >= coupon.usage_limit:
                raise ValueError("Coupon usage limit has been reached")
            if subtotal < Decimal(coupon.minimum_order):
                raise ValueError("Order does not meet the coupon minimum")
            discount = money(subtotal * Decimal(coupon.discount_value) / Decimal(100)) if coupon.discount_type == "percent" else money(coupon.discount_value)
            discount = min(discount, subtotal)
        tax = money((subtotal - discount) * settings.demo_store_tax_rate)
        return {"subtotal": decimal_text(subtotal), "discount": decimal_text(discount), "tax": decimal_text(tax), "total": decimal_text(money(subtotal - discount + tax)), "simulated": True}

    async def checkout(self, db: AsyncSession, farmer_id: str, payload: FarmerOrderCreate) -> dict:
        existing = await db.execute(select(FarmerOrderRecord).where(FarmerOrderRecord.farmer_id == farmer_id, FarmerOrderRecord.idempotency_key == payload.idempotency_key))
        existing_order = existing.scalar_one_or_none()
        if existing_order:
            return next(order for order in await self.orders(db, farmer_id) if order["id"] == existing_order.id)
        cart_rows = (await db.execute(select(FarmerCartItemRecord).where(FarmerCartItemRecord.farmer_id == farmer_id))).scalars().all()
        if not cart_rows:
            raise ValueError("Cart is empty")
        totals: dict[str, int] = {}
        for row in cart_rows:
            totals[row.product_id] = totals.get(row.product_id, 0) + row.quantity
        if any(quantity < 1 or quantity > 99 for quantity in totals.values()):
            raise ValueError("Quantity must be between 1 and 99 per product")
        products = {item.id: item for item in (await db.execute(select(FarmerProductRecord).where(FarmerProductRecord.id.in_(list(totals))).with_for_update())).scalars().all()}
        if len(products) != len(totals):
            raise ValueError("One or more products are unavailable")
        subtotal = Decimal(0)
        for product_id, quantity in totals.items():
            product = products[product_id]
            if product.status != "active" or quantity > product.stock:
                raise ValueError(f"Insufficient stock for {product.name}")
            subtotal += Decimal(product.price) * quantity
        subtotal = money(subtotal)
        coupon = None
        discount = Decimal(0)
        if payload.coupon_code:
            coupon = (await db.execute(select(FarmerCouponRecord).where(FarmerCouponRecord.code == payload.coupon_code.strip().upper()).with_for_update())).scalar_one_or_none()
            today = date.today()
            if not coupon or coupon.status != "active" or coupon.starts_on > today or coupon.ends_on < today:
                raise ValueError("Coupon is not valid today")
            if coupon.usage_limit is not None and coupon.redeemed_count >= coupon.usage_limit:
                raise ValueError("Coupon usage limit has been reached")
            if subtotal < Decimal(coupon.minimum_order):
                raise ValueError("Order does not meet the coupon minimum")
            if coupon.discount_type == "percent":
                discount = money(subtotal * Decimal(coupon.discount_value) / Decimal(100))
            else:
                discount = money(coupon.discount_value)
            discount = min(discount, subtotal)
        tax = money((subtotal - discount) * settings.demo_store_tax_rate)
        total = money(subtotal - discount + tax)
        order_id = _new_id()
        now = _now()
        order = FarmerOrderRecord(
            id=order_id,
            farmer_id=farmer_id,
            order_number=f"ORD-{now:%Y%m%d}-{order_id[:8].upper()}",
            idempotency_key=payload.idempotency_key,
            coupon_code=coupon.code if coupon else None,
            subtotal=subtotal,
            discount=discount,
            tax=tax,
            total=total,
            status="confirmed",
            payment_status="simulated",
            simulated=True,
        )
        db.add(order)
        for product_id, quantity in totals.items():
            product = products[product_id]
            amount = money(Decimal(product.price) * quantity)
            product.stock -= quantity
            db.add(FarmerOrderItemRecord(id=_new_id(), order_id=order_id, product_id=product.id, product_name=product.name, quantity=quantity, unit_price=product.price, amount=amount))
        if coupon:
            coupon.redeemed_count += 1
        for row in cart_rows:
            await db.delete(row)
        await self._add_notification(db, farmer_id, "orders", "Demo order placed", f"{order.order_number} was placed using simulated checkout. No payment was taken.", "order", order_id)
        if coupon:
            await self._add_notification(db, farmer_id, "coupons", "Demo coupon redeemed", f"{coupon.code} was applied to {order.order_number}.", "order", order_id)
        try:
            await db.commit()
        except IntegrityError:
            await db.rollback()
            existing = await db.execute(select(FarmerOrderRecord).where(FarmerOrderRecord.farmer_id == farmer_id, FarmerOrderRecord.idempotency_key == payload.idempotency_key))
            existing_order = existing.scalar_one_or_none()
            if existing_order:
                return next(order for order in await self.orders(db, farmer_id) if order["id"] == existing_order.id)
            raise ValueError("Unable to place this demo order") from None
        return next(order for order in await self.orders(db, farmer_id) if order["id"] == order_id)

    async def cancel_order(self, db: AsyncSession, farmer_id: str, order_id: str) -> dict:
        result = await db.execute(select(FarmerOrderRecord).where(FarmerOrderRecord.id == order_id, FarmerOrderRecord.farmer_id == farmer_id).with_for_update())
        order = result.scalar_one_or_none()
        if not order:
            raise LookupError("Order not found")
        if order.status != "confirmed":
            raise ValueError("Only confirmed simulated orders can be cancelled")
        lines = (await db.execute(select(FarmerOrderItemRecord).where(FarmerOrderItemRecord.order_id == order.id))).scalars().all()
        product_ids = [line.product_id for line in lines]
        products = {item.id: item for item in (await db.execute(select(FarmerProductRecord).where(FarmerProductRecord.id.in_(product_ids)).with_for_update())).scalars().all()} if product_ids else {}
        for line in lines:
            product = products.get(line.product_id)
            if product:
                product.stock += line.quantity
        if order.coupon_code:
            coupon = (await db.execute(select(FarmerCouponRecord).where(FarmerCouponRecord.code == order.coupon_code).with_for_update())).scalar_one_or_none()
            if coupon:
                coupon.redeemed_count = max(0, coupon.redeemed_count - 1)
        order.status = "cancelled"
        await self._add_notification(db, farmer_id, "orders", "Demo order cancelled", f"{order.order_number} was cancelled. Inventory was restored; no payment was taken.", "order", order.id)
        await db.commit()
        return next(item for item in await self.orders(db, farmer_id) if item["id"] == order.id)

    async def livestock(self, db: AsyncSession, farmer_id: str) -> list[dict]:
        rows = (await db.execute(select(FarmerLivestockRecord).where(FarmerLivestockRecord.farmer_id == farmer_id, FarmerLivestockRecord.status == "active").order_by(FarmerLivestockRecord.tag_number))).scalars().all()
        return [{"id": row.id, "tag_number": row.tag_number, "name": row.name, "species": row.species, "breed": row.breed, "age_years": decimal_text(row.age_years), "status": row.status} for row in rows]

    async def appointments(self, db: AsyncSession, farmer_id: str) -> list[FarmerAppointmentRecord]:
        return list((await db.execute(select(FarmerAppointmentRecord).where(FarmerAppointmentRecord.farmer_id == farmer_id).order_by(FarmerAppointmentRecord.appointment_date, FarmerAppointmentRecord.start_time))).scalars().all())

    async def book_appointment(self, db: AsyncSession, farmer_id: str, payload: FarmerAppointmentCreate) -> FarmerAppointmentRecord:
        if payload.appointment_date < date.today():
            raise ValueError("Choose a future appointment date")
        if payload.start_time < time(8) or payload.start_time >= time(17):
            raise ValueError("Demo appointments are available from 08:00 to 16:59")
        allowed_types = {"general health check-up", "vaccination", "pregnancy examination", "illness consultation", "other"}
        if payload.appointment_type.casefold() not in allowed_types:
            raise ValueError("Choose a supported veterinary appointment type")
        animal = await db.execute(select(FarmerLivestockRecord).where(FarmerLivestockRecord.id == payload.livestock_id, FarmerLivestockRecord.farmer_id == farmer_id, FarmerLivestockRecord.status == "active"))
        livestock = animal.scalar_one_or_none()
        if not livestock:
            raise LookupError("Livestock record not found")
        existing = await db.execute(select(FarmerAppointmentRecord.id).where(
            FarmerAppointmentRecord.farmer_id == farmer_id,
            FarmerAppointmentRecord.appointment_date == payload.appointment_date,
            FarmerAppointmentRecord.start_time == payload.start_time,
            FarmerAppointmentRecord.status.in_(["requested", "confirmed", "rescheduled"]),
        ))
        if existing.scalar_one_or_none():
            raise ValueError("This demo appointment slot is already requested")
        item = FarmerAppointmentRecord(
            id=_new_id(), farmer_id=farmer_id, livestock_id=livestock.id, livestock_tag=livestock.tag_number,
            livestock_name=livestock.name, appointment_type=payload.appointment_type,
            appointment_date=payload.appointment_date, start_time=payload.start_time,
            issue_description=payload.issue_description.strip(), doctor_name=None, status="requested",
        )
        db.add(item)
        await self._add_notification(db, farmer_id, "veterinary", "Appointment request saved", f"Your {item.appointment_type.lower()} request for {livestock.name} is awaiting review. It is not a veterinary confirmation.", "appointment", item.id)
        try:
            await db.commit()
        except IntegrityError:
            await db.rollback()
            raise ValueError("This demo appointment slot is already requested") from None
        await db.refresh(item)
        return item

    async def reschedule_appointment(self, db: AsyncSession, farmer_id: str, appointment_id: str, appointment_date: date, start_time: time) -> FarmerAppointmentRecord:
        if appointment_date < date.today() or start_time < time(8) or start_time >= time(17):
            raise ValueError("Choose an available future demo appointment slot")
        result = await db.execute(select(FarmerAppointmentRecord).where(FarmerAppointmentRecord.id == appointment_id, FarmerAppointmentRecord.farmer_id == farmer_id).with_for_update())
        item = result.scalar_one_or_none()
        if not item:
            raise LookupError("Appointment not found")
        if item.status != "requested":
            raise ValueError("Only unconfirmed appointment requests can be rescheduled")
        conflict = await db.execute(select(FarmerAppointmentRecord.id).where(
            FarmerAppointmentRecord.farmer_id == farmer_id,
            FarmerAppointmentRecord.appointment_date == appointment_date,
            FarmerAppointmentRecord.start_time == start_time,
            FarmerAppointmentRecord.id != appointment_id,
            FarmerAppointmentRecord.status.in_(["requested", "confirmed", "rescheduled"]),
        ))
        if conflict.scalar_one_or_none():
            raise ValueError("This demo appointment slot is already requested")
        item.appointment_date = appointment_date
        item.start_time = start_time
        item.status = "rescheduled"
        item.updated_at = _now()
        await db.commit()
        await db.refresh(item)
        return item

    async def cancel_appointment(self, db: AsyncSession, farmer_id: str, appointment_id: str) -> FarmerAppointmentRecord:
        result = await db.execute(select(FarmerAppointmentRecord).where(FarmerAppointmentRecord.id == appointment_id, FarmerAppointmentRecord.farmer_id == farmer_id))
        item = result.scalar_one_or_none()
        if not item:
            raise LookupError("Appointment not found")
        if item.status != "requested":
            raise ValueError("Only unconfirmed appointment requests can be cancelled")
        item.status = "cancelled"
        item.updated_at = _now()
        await db.commit()
        await db.refresh(item)
        return item

    async def notifications(self, db: AsyncSession, farmer_id: str, category: str | None = None, read: bool | None = None, search: str | None = None) -> list[FarmerNotificationRecord]:
        query = select(FarmerNotificationRecord).where(FarmerNotificationRecord.farmer_id == farmer_id)
        if category:
            query = query.where(FarmerNotificationRecord.category == category)
        if read is not None:
            query = query.where(FarmerNotificationRecord.is_read.is_(read))
        if search:
            term = f"%{search.strip()}%"
            query = query.where(or_(FarmerNotificationRecord.title.ilike(term), FarmerNotificationRecord.message.ilike(term)))
        return list((await db.execute(query.order_by(FarmerNotificationRecord.created_at.desc()))).scalars().all())

    async def notification_by_id(self, db: AsyncSession, farmer_id: str, notification_id: str) -> FarmerNotificationRecord | None:
        result = await db.execute(select(FarmerNotificationRecord).where(FarmerNotificationRecord.id == notification_id, FarmerNotificationRecord.farmer_id == farmer_id))
        return result.scalar_one_or_none()

    async def delete_notification(self, db: AsyncSession, farmer_id: str, notification_id: str) -> bool:
        item = await self.notification_by_id(db, farmer_id, notification_id)
        if not item:
            return False
        await db.delete(item)
        await db.commit()
        return True

    async def mark_notification_read(self, db: AsyncSession, farmer_id: str, notification_id: str) -> FarmerNotificationRecord:
        result = await db.execute(select(FarmerNotificationRecord).where(FarmerNotificationRecord.id == notification_id, FarmerNotificationRecord.farmer_id == farmer_id))
        item = result.scalar_one_or_none()
        if not item:
            raise LookupError("Notification not found")
        item.is_read = True
        await db.commit()
        await db.refresh(item)
        return item

    async def mark_all_notifications_read(self, db: AsyncSession, farmer_id: str) -> int:
        rows = await self.notifications(db, farmer_id, read=False)
        for row in rows:
            row.is_read = True
        await db.commit()
        return len(rows)

    async def settings_data(self, db: AsyncSession, user: dict) -> dict:
        profile = await self.profile(db, user)
        return self._settings_dict(await self._settings(db, user["id"]), profile["full_name"])

    async def update_settings(self, db: AsyncSession, user: dict, payload: FarmerSettingsUpdate) -> dict:
        farmer_id = user["id"]
        current = await self._settings(db, farmer_id)
        if not current:
            current = FarmerSettingsRecord(
                user_id=farmer_id,
                notification_preferences=dict(DEFAULT_NOTIFICATION_PREFERENCES),
                ui_preferences=dict(DEFAULT_UI_PREFERENCES),
                livestock_preferences=dict(DEFAULT_LIVESTOCK_PREFERENCES),
                bank_details={**DEFAULT_BANK_DETAILS, "account_holder": user.get("full_name") or DEFAULT_BANK_DETAILS["account_holder"]},
            )
            db.add(current)
        changes = payload.model_dump(exclude_none=True)
        allowed_notifications = set(DEFAULT_NOTIFICATION_PREFERENCES)
        allowed_livestock = set(DEFAULT_LIVESTOCK_PREFERENCES)
        allowed_themes = {"light", "dark", "system"}
        allowed_sizes = {"small", "normal", "large"}
        allowed_contrast = {"standard", "high"}
        allowed_languages = {"en", "kn", "hi", "ta", "te"}
        if "notification_preferences" in changes:
            next_values = {**DEFAULT_NOTIFICATION_PREFERENCES, **(current.notification_preferences or {})}
            next_values.update({key: value for key, value in changes["notification_preferences"].items() if key in allowed_notifications})
            current.notification_preferences = next_values
        if "livestock_preferences" in changes:
            next_values = {**DEFAULT_LIVESTOCK_PREFERENCES, **(current.livestock_preferences or {})}
            next_values.update({key: value for key, value in changes["livestock_preferences"].items() if key in allowed_livestock})
            current.livestock_preferences = next_values
        if "ui_preferences" in changes:
            next_values = {**DEFAULT_UI_PREFERENCES, **(current.ui_preferences or {})}
            for key, value in changes["ui_preferences"].items():
                if key == "theme" and value in allowed_themes:
                    next_values[key] = value
                elif key == "font_size" and value in allowed_sizes:
                    next_values[key] = value
                elif key == "contrast" and value in allowed_contrast:
                    next_values[key] = value
                elif key == "language" and value in allowed_languages:
                    next_values[key] = value
            current.ui_preferences = next_values
        if "bank_details" in changes:
            details = changes["bank_details"]
            current.bank_details = {
                "bank_name": " ".join(details["bank_name"].split()),
                "account_holder": " ".join(details["account_holder"].split()),
                "account_last4": details["account_last4"],
                "masked_account_number": f"•••• •••• {details['account_last4']}",
                "ifsc": details["ifsc"].upper(),
                "verification_status": "not_verified",
                "change_request_status": "pending_review",
                "demo_account": True,
            }
        await db.commit()
        return await self.settings_data(db, user)

    async def create_support_ticket(self, db: AsyncSession, farmer_id: str, payload: SupportTicketCreate) -> FarmerSupportTicketRecord:
        item_id = _new_id()
        item = FarmerSupportTicketRecord(
            id=item_id,
            farmer_id=farmer_id,
            reference=f"SUP-{date.today():%Y%m%d}-{item_id[:6].upper()}",
            category=payload.category.strip(),
            subject=" ".join(payload.subject.split()),
            description=payload.description.strip(),
            status="open",
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    async def support_tickets(self, db: AsyncSession, farmer_id: str) -> list[FarmerSupportTicketRecord]:
        return list((await db.execute(select(FarmerSupportTicketRecord).where(FarmerSupportTicketRecord.farmer_id == farmer_id).order_by(FarmerSupportTicketRecord.created_at.desc()))).scalars().all())

    async def news(self, db: AsyncSession, search: str | None = None, category: str | None = None) -> list[dict]:
        query = select(FarmerNewsRecord).where(FarmerNewsRecord.status == "published")
        if category:
            query = query.where(FarmerNewsRecord.category == category)
        if search:
            term = f"%{search.strip()}%"
            query = query.where(or_(FarmerNewsRecord.title.ilike(term), FarmerNewsRecord.description.ilike(term)))
        rows = (await db.execute(query.order_by(FarmerNewsRecord.published_at.desc()))).scalars().all()
        return [{"id": row.id, "title": row.title, "description": row.description, "category": row.category, "published_at": row.published_at.isoformat(), "issuing_organization": row.issuing_organization, "source_label": row.source_label, "is_demo": row.is_demo} for row in rows]

    async def schemes(self, db: AsyncSession, search: str | None = None, category: str | None = None) -> list[dict]:
        query = select(FarmerSchemeRecord).where(FarmerSchemeRecord.status == "published")
        if category:
            query = query.where(FarmerSchemeRecord.category == category)
        if search:
            term = f"%{search.strip()}%"
            query = query.where(or_(FarmerSchemeRecord.name.ilike(term), FarmerSchemeRecord.description.ilike(term), FarmerSchemeRecord.category.ilike(term)))
        rows = (await db.execute(query.order_by(FarmerSchemeRecord.name))).scalars().all()
        return [{"id": row.id, "name": row.name, "description": row.description, "category": row.category, "eligibility": row.eligibility, "benefits": row.benefits, "required_documents": row.required_documents or [], "application_procedure": row.application_procedure, "source_label": row.source_label, "official_url": row.official_url, "deadline": row.deadline.isoformat() if row.deadline else None, "is_verified": row.is_verified, "demo_content": not row.is_verified} for row in rows]

    async def feedback(self, db: AsyncSession, farmer_id: str, feature_name: str, message: str) -> FarmerFeedbackRecord:
        item = FarmerFeedbackRecord(id=_new_id(), farmer_id=farmer_id, feature_name=feature_name.strip(), message=message.strip(), status="received")
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    async def chat_history(self, db: AsyncSession, farmer_id: str, limit: int = 40) -> list[dict]:
        rows = (await db.execute(select(FarmerChatMessageRecord).where(FarmerChatMessageRecord.farmer_id == farmer_id).order_by(FarmerChatMessageRecord.created_at.desc()).limit(limit))).scalars().all()
        return [{"id": row.id, "conversation_id": row.conversation_id, "role": row.role, "message": row.message, "created_at": row.created_at.isoformat()} for row in reversed(rows)]

    async def ask(self, db: AsyncSession, user: dict, message: str, conversation_id: str | None = None) -> dict:
        farmer_id = user["id"]
        conversation = conversation_id or _new_id()
        db.add(FarmerChatMessageRecord(id=_new_id(), farmer_id=farmer_id, conversation_id=conversation, role="user", message=message.strip()))
        lower = message.casefold()
        is_kannada = any("\u0c80" <= character <= "\u0cff" for character in lower)
        today = date.today()
        collections = (await db.execute(select(FarmerCollectionRecord).where(FarmerCollectionRecord.farmer_id == farmer_id))).scalars().all()
        if "milk" in lower or "collection" in lower or "litre" in lower or "ಹಾಲು" in lower or "ಸಂಗ್ರಹ" in lower or "ಲೀಟರ್" in lower:
            selected = [row for row in collections if row.collection_date.year == today.year and row.collection_date.month == today.month]
            quantity = sum((Decimal(row.quantity_litres) for row in selected), Decimal(0))
            answer = f"ಈ ತಿಂಗಳು ನಿಮ್ಮ ಪ್ರದರ್ಶನ ದಾಖಲೆಗಳಲ್ಲಿ {decimal_text(quantity)} ಲೀಟರ್ ಹಾಲು, {len(selected)} ಸೆಷನ್‌ಗಳಲ್ಲಿ ಸಂಗ್ರಹವಾಗಿದೆ." if is_kannada else f"Your synthetic demo records show {decimal_text(quantity)} L collected this month across {len(selected)} sessions."
        elif "pending" in lower or "payment" in lower or "paid" in lower or "ಪಾವತಿ" in lower or "ಬಾಕಿ" in lower:
            pending = max(Decimal((await self.passbook(db, farmer_id))["closing_balance"]), Decimal(0))
            answer = f"ನಿಮ್ಮ ಪ್ರದರ್ಶನ ದಾಖಲೆಗಳಲ್ಲಿ ₹{decimal_text(money(pending))} ಬಾಕಿ ಇದೆ. ಯಾವುದೇ ನೈಜ ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ ನಡೆದಿಲ್ಲ." if is_kannada else f"Your synthetic demo records show ₹{decimal_text(money(pending))} pending. No real bank transfer is represented."
        elif "appointment" in lower or "vet" in lower or "doctor" in lower or "ಅಪಾಯಿಂಟ್" in lower or "ಪಶುವೈದ್ಯ" in lower:
            answer = "ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಶೀಘ್ರದಲ್ಲೇ ಲಭ್ಯವಾಗಲಿವೆ. ಈ ಪ್ರದರ್ಶನದಲ್ಲಿ ಬುಕಿಂಗ್ ಅಥವಾ ವೇಳಾಪಟ್ಟಿ ಲಭ್ಯವಿಲ್ಲ." if is_kannada else "My Appointments is coming soon. Appointment booking and scheduling are not available in this Farmer Portal demonstration."
        elif "coupon" in lower or "offer" in lower or "ಕೂಪನ್" in lower or "ಆಫರ್" in lower:
            coupon_rows = await self.coupons(db)
            available = [row.code for row in coupon_rows if _coupon_dict(row)["status"] == "active"]
            answer = f"ಲಭ್ಯವಿರುವ ಪ್ರದರ್ಶನ ಕೂಪನ್ ಕೋಡ್‌ಗಳು: {', '.join(available)}." if is_kannada and available else "ಈಗ ಸಕ್ರಿಯ ಪ್ರದರ್ಶನ ಕೂಪನ್‌ಗಳಿಲ್ಲ." if is_kannada else f"Available demo coupon codes: {', '.join(available)}." if available else "There are no active demo coupons right now."
        elif "latest" in lower or "recent" in lower or "ಇತ್ತೀಚಿನ" in lower:
            latest = max(collections, key=lambda row: row.collected_at, default=None)
            if is_kannada:
                answer = f"ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಸಂಗ್ರಹಣೆ {latest.collection_date:%d %b %Y} ರಂದು {latest.session} ಪಾಳಿಯಲ್ಲಿ {decimal_text(latest.quantity_litres)} ಲೀಟರ್ ಆಗಿತ್ತು." if latest else "ಇನ್ನೂ ಯಾವುದೇ ಹಾಲು ಸಂಗ್ರಹಣೆ ದಾಖಲಾಗಿಲ್ಲ."
            else:
                answer = f"Your latest collection was {decimal_text(latest.quantity_litres)} L on {latest.collection_date:%d %b %Y} ({latest.session})." if latest else "No milk collections are recorded yet."
        else:
            answer = "ನಿಮ್ಮ ಹಾಲು ಸಂಗ್ರಹಣೆ, ಪಾವತಿ, ಇತ್ತೀಚಿನ ದಾಖಲೆಗಳು ಮತ್ತು ಕೂಪನ್‌ಗಳ ಬಗ್ಗೆ ಸಹಾಯ ಮಾಡಬಹುದು. ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಶೀಘ್ರದಲ್ಲೇ ಲಭ್ಯವಾಗಲಿವೆ." if is_kannada else "I can answer questions about this month’s milk, pending payments, your latest collection, and coupons using your synthetic demonstration records. My Appointments is coming soon."
        db.add(FarmerChatMessageRecord(id=_new_id(), farmer_id=farmer_id, conversation_id=conversation, role="assistant", message=answer))
        await db.commit()
        return {"conversation_id": conversation, "answer": answer, "response_mode": "rule_based_demo", "messages": await self.chat_history(db, farmer_id)}

    async def reports(
        self,
        db: AsyncSession,
        farmer_id: str,
        date_from: date | None = None,
        date_to: date | None = None,
        milk_type: str | None = None,
        shift: str | None = None,
    ) -> dict:
        query = select(FarmerCollectionRecord).where(FarmerCollectionRecord.farmer_id == farmer_id)
        if date_from:
            query = query.where(FarmerCollectionRecord.collection_date >= date_from)
        if date_to:
            query = query.where(FarmerCollectionRecord.collection_date <= date_to)
        if milk_type in {"cow", "buffalo"}:
            query = query.where(FarmerCollectionRecord.milk_type == milk_type)
        if shift in {"morning", "evening"}:
            query = query.where(FarmerCollectionRecord.session == shift)
        rows = (await db.execute(query.order_by(FarmerCollectionRecord.collection_date))).scalars().all()
        group: dict[str, dict] = {}
        for row in rows:
            key = row.collection_date.strftime("%Y-%m")
            current = group.setdefault(key, {"month": key, "quantity": Decimal(0), "earnings": Decimal(0), "count": 0})
            current["quantity"] += Decimal(row.quantity_litres)
            current["earnings"] += Decimal(row.total_amount)
            current["count"] += 1
        monthly = [{"month": key, "quantity": decimal_text(value["quantity"]), "earnings": decimal_text(value["earnings"]), "sessions": value["count"]} for key, value in sorted(group.items())]
        total_quantity = sum((Decimal(row.quantity_litres) for row in rows), Decimal(0))
        total_earnings = sum((Decimal(row.total_amount) for row in rows), Decimal(0))
        average_fat = sum((Decimal(row.fat_percent) for row in rows), Decimal(0)) / len(rows) if rows else Decimal(0)
        average_snf = sum((Decimal(row.snf_percent) for row in rows), Decimal(0)) / len(rows) if rows else Decimal(0)
        by_type: dict[str, Decimal] = {"cow": Decimal(0), "buffalo": Decimal(0)}
        by_shift: dict[str, Decimal] = {"morning": Decimal(0), "evening": Decimal(0)}
        for row in rows:
            by_type[row.milk_type] += Decimal(row.quantity_litres)
            by_shift[row.session] += Decimal(row.quantity_litres)
        return {
            "total_sessions": len(rows),
            "total_quantity": decimal_text(total_quantity),
            "total_earnings": decimal_text(total_earnings),
            "average_fat": decimal_text(average_fat),
            "average_snf": decimal_text(average_snf),
            "by_milk_type": {key: decimal_text(value) for key, value in by_type.items()},
            "by_shift": {key: decimal_text(value) for key, value in by_shift.items()},
            "monthly": monthly,
            "collections": [_collection_dict(row) for row in rows],
        }

    async def dashboard(self, db: AsyncSession, user: dict) -> dict:
        farmer_id = user["id"]
        today = date.today()
        collections = (await db.execute(select(FarmerCollectionRecord).where(FarmerCollectionRecord.farmer_id == farmer_id))).scalars().all()
        payments = await self.list_payments(db, farmer_id)
        notifications = await self.notifications(db, farmer_id)
        coupons = await self.coupons(db)
        current_month = [row for row in collections if row.collection_date.year == today.year and row.collection_date.month == today.month]
        today_rows = [row for row in collections if row.collection_date == today]
        all_earnings = sum((Decimal(row.total_amount) for row in collections), Decimal(0))
        paid = sum((Decimal(row.net_payable) for row in payments if row.status == "completed"), Decimal(0))
        morning = sum((Decimal(row.quantity_litres) for row in today_rows if row.session == "morning"), Decimal(0))
        evening = sum((Decimal(row.quantity_litres) for row in today_rows if row.session == "evening"), Decimal(0))
        today_quantity = morning + evening
        current_month_quantity = sum((Decimal(row.quantity_litres) for row in current_month), Decimal(0))
        current_month_earnings = sum((Decimal(row.total_amount) for row in current_month), Decimal(0))
        pending_balance = max(Decimal((await self.passbook(db, farmer_id))["closing_balance"]), Decimal(0))
        last_payment = max((row for row in payments if row.status == "completed"), key=lambda row: row.settlement_date or row.created_at, default=None)
        active_coupons = [item for item in coupons if _coupon_dict(item)["status"] == "active"]
        return {
            "today": today.isoformat(),
            "today_quantity": decimal_text(today_quantity),
            "today_amount": decimal_text(sum((Decimal(row.total_amount) for row in today_rows), Decimal(0))),
            "morning_quantity": decimal_text(morning),
            "evening_quantity": decimal_text(evening),
            "current_month_quantity": decimal_text(current_month_quantity),
            "current_month_earnings": decimal_text(current_month_earnings),
            "total_earnings": decimal_text(all_earnings),
            "paid_amount": decimal_text(paid),
            "pending_amount": format(money(pending_balance), "f"),
            "average_fat": decimal_text(sum((Decimal(row.fat_percent) for row in current_month), Decimal(0)) / len(current_month) if current_month else Decimal(0)),
            "average_snf": decimal_text(sum((Decimal(row.snf_percent) for row in current_month), Decimal(0)) / len(current_month) if current_month else Decimal(0)),
            "active_coupon_count": len(active_coupons),
            "unread_notifications": sum(not item.is_read for item in notifications),
            "recent_collections": [_collection_dict(row) for row in sorted(collections, key=lambda row: row.collected_at, reverse=True)[:8]],
            "upcoming_appointments": [],
            "recent_notifications": [_notification_dict(item) for item in notifications[:5]],
            "last_completed_payment": _payment_dict(last_payment) if last_payment else None,
        }

    async def workspace(self, db: AsyncSession, user: dict) -> dict:
        farmer_id = user["id"]
        profile = await self.profile(db, user)
        collections = (await db.execute(select(FarmerCollectionRecord).where(FarmerCollectionRecord.farmer_id == farmer_id).order_by(FarmerCollectionRecord.collected_at.desc()))).scalars().all()
        payments = await self.list_payments(db, farmer_id)
        ledger = await self.passbook(db, farmer_id)
        products = await self.list_products(db)
        coupons = await self.coupons(db)
        cart = await self.cart(db, farmer_id)
        orders = await self.orders(db, farmer_id)
        livestock = await self.livestock(db, farmer_id)
        appointments = await self.appointments(db, farmer_id)
        notifications = await self.notifications(db, farmer_id)
        settings_data = self._settings_dict(await self._settings(db, farmer_id), profile["full_name"])
        tickets = await self.support_tickets(db, farmer_id)
        chat = await self.chat_history(db, farmer_id)
        news = await self.news(db)
        schemes = await self.schemes(db)
        reports = await self.reports(db, farmer_id)
        dashboard = await self.dashboard(db, user)
        return {
            "profile": profile,
            "dashboard": dashboard,
            "collections": [_collection_dict(row) for row in collections],
            "payments": [_payment_dict(row) for row in payments],
            "passbook": ledger,
            "products": [_product_dict(row) for row in products],
            "coupons": [_coupon_dict(row) for row in coupons],
            "cart": cart,
            "orders": orders,
            "livestock": livestock,
            "appointments": [_appointment_dict(row) for row in appointments],
            "notifications": [_notification_dict(row) for row in notifications],
            "settings": settings_data,
            "news": news,
            "schemes": schemes,
            "support_tickets": [{"id": row.id, "reference": row.reference, "category": row.category, "subject": row.subject, "description": row.description, "status": row.status, "created_at": row.created_at.isoformat()} for row in tickets],
            "chat_history": chat,
            "reports": reports,
            "app_version": settings.app_version,
            "demo_label": "DEMO ACCOUNT — SIMULATED DATA",
        }


farmer_portal_service = FarmerPortalService()
