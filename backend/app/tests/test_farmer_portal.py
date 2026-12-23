from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.auth.service import _development_mode, _mobile_key, demo_auth_enabled, demo_farmer_login, refresh_session
from app.core.config import settings
from app.core.demo import DEMO_FARMER_EMAIL, DEMO_FARMER_IDENTIFIER, DEMO_FARMER_MOBILE, DEMO_FARMER_NAME, DEMO_FARMER_USER_ID, demo_milk_rate
from app.core.security import decode_token
from app.database.base import Base
from app.models.auth import AuthSession, AuthUser
from app.models.farmer_portal import (
    FarmerCartItemRecord,
    FarmerCollectionRecord,
    FarmerCouponRecord,
    FarmerLedgerEntry,
    FarmerLivestockRecord,
    FarmerPaymentRecord,
    FarmerProductRecord,
)
from app.schemas.farmer import CollectionCreate
from app.schemas.farmer_portal import FarmerAppointmentCreate, FarmerOrderCreate
from app.services.farmer_portal_service import FarmerPortalService


@pytest_asyncio.fixture
async def db_session():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    factory = async_sessionmaker(engine, expire_on_commit=False)
    async with factory() as session:
        yield session
    await engine.dispose()


def test_demo_milk_rates_are_date_sensitive_and_november_stays_within_requested_band():
    october_rate = demo_milk_rate(Decimal("4.0"), Decimal("8.5"), date(2026, 10, 15))
    november_rate = demo_milk_rate(Decimal("4.0"), Decimal("8.5"), date(2026, 11, 15))

    assert Decimal("28.0") <= october_rate <= Decimal("29.0")
    assert Decimal("52.0") <= november_rate <= Decimal("54.0")


@pytest.mark.asyncio
async def test_farmer_assistant_marks_appointments_coming_soon_in_both_languages(db_session):
    service = FarmerPortalService()
    farmer = {"id": "farmer-assistant", "full_name": "Demo Farmer"}

    english = await service.ask(db_session, farmer, "When are my appointments available?")
    kannada = await service.ask(db_session, farmer, "ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಲಭ್ಯವಿವೆಯೇ?")

    assert "coming soon" in english["answer"].lower()
    assert "ಶೀಘ್ರದಲ್ಲೇ" in kannada["answer"]


@pytest.mark.asyncio
async def test_collection_ledger_and_payment_share_authoritative_amounts(db_session):
    service = FarmerPortalService()
    farmer = {"id": "farmer-a", "identifier": "KL-FAR-A", "full_name": "Demo Farmer"}
    now = datetime(2026, 11, 15, 5, 30, tzinfo=timezone.utc)
    collection = await service.create_collection(
        db_session,
        farmer,
        CollectionCreate(
            collection_center_id="client-supplied-center",
            collected_at=now,
            session="morning",
            milk_type="cow",
            quantity_litres=Decimal("10.0"),
            fat_percent=Decimal("4.0"),
            snf_percent=Decimal("8.5"),
            clr=Decimal("28.5"),
        ),
    )

    assert Decimal(collection.rate_per_litre) == Decimal("52.8200")
    assert Decimal(collection.total_amount) == Decimal("528.20")
    assert collection.collection_center_id == "DEMO-CENTER-169"
    ledger = await service.passbook(db_session, farmer["id"])
    assert ledger["closing_balance"] == "528.20"
    assert len(ledger["entries"]) == 1

    payment = FarmerPaymentRecord(
        id="payment-a",
        farmer_id=farmer["id"],
        payment_reference="PAY-DEMO-A",
        period_start=date.today().replace(day=1),
        period_end=date.today(),
        gross_earnings=Decimal(collection.total_amount),
        total_deductions=Decimal("0.00"),
        net_payable=Decimal(collection.total_amount),
        status="pending",
        payment_method="simulated",
        simulated=True,
        created_at=now,
    )
    db_session.add(payment)
    await db_session.commit()

    completed = await service.complete_simulated_payment(db_session, farmer["id"], payment.id)
    assert completed.status == "completed"
    assert (await service.passbook(db_session, farmer["id"]))["closing_balance"] == "0.00"
    with pytest.raises(ValueError, match="Only pending"):
        await service.complete_simulated_payment(db_session, farmer["id"], payment.id)


@pytest.mark.asyncio
async def test_checkout_is_server_calculated_idempotent_and_stock_scoped(db_session):
    service = FarmerPortalService()
    farmer_id = "farmer-store"
    today = date.today()
    product = FarmerProductRecord(
        id="product-a", sku="DEMO-FEED-A", name="Demo cattle feed", category="Feed",
        description="Synthetic test product", price=Decimal("100.00"), stock=5, unit="bag", status="active",
    )
    coupon = FarmerCouponRecord(
        id="coupon-a", code="TEST10", description="Test coupon", discount_type="percent",
        discount_value=Decimal("10.00"), minimum_order=Decimal("100.00"), starts_on=today - timedelta(days=1),
        ends_on=today + timedelta(days=1), usage_limit=1, redeemed_count=0, status="active",
    )
    db_session.add_all([product, coupon, FarmerCartItemRecord(id="cart-a", farmer_id=farmer_id, product_id=product.id, quantity=2)])
    await db_session.commit()

    preview = await service.checkout_preview(db_session, farmer_id, "TEST10")
    assert preview == {"subtotal": "200.00", "discount": "20.00", "tax": "9.00", "total": "189.00", "simulated": True}

    payload = FarmerOrderCreate(coupon_code="TEST10", idempotency_key="order-idempotency-001")
    first = await service.checkout(db_session, farmer_id, payload)
    second = await service.checkout(db_session, farmer_id, payload)
    assert first["id"] == second["id"]
    assert first["total"] == "189.00"
    assert product.stock == 3
    assert coupon.redeemed_count == 1
    assert (await service.cart(db_session, farmer_id))["items"] == []


@pytest.mark.asyncio
async def test_receipts_and_appointments_are_farmer_scoped(db_session):
    service = FarmerPortalService()
    farmer_id = "farmer-appointments"
    animal = FarmerLivestockRecord(
        id="animal-a", farmer_id=farmer_id, tag_number="DEMO-TAG-01", name="Lakshmi",
        species="cow", breed="Hallikar", age_years=Decimal("4.0"), status="active",
    )
    db_session.add(animal)
    await db_session.commit()

    payload = FarmerAppointmentCreate(
        livestock_id=animal.id,
        appointment_type="General health check-up",
        appointment_date=date.today() + timedelta(days=2),
        start_time=time(10, 30),
        issue_description="Routine demo check-up request",
    )
    booked = await service.book_appointment(db_session, farmer_id, payload)
    assert booked.status == "requested"
    with pytest.raises(ValueError, match="already requested"):
        await service.book_appointment(db_session, farmer_id, payload)

    assert await service.receipt(db_session, "another-farmer", booked.id) is None
    notifications = await service.notifications(db_session, farmer_id)
    assert len(notifications) == 1
    assert notifications[0].category == "veterinary"


@pytest.mark.asyncio
async def test_passbook_period_carries_forward_opening_balance(db_session):
    service = FarmerPortalService()
    farmer_id = "farmer-ledger-period"
    db_session.add_all([
        FarmerLedgerEntry(
            id="ledger-before", farmer_id=farmer_id, transaction_type="milk_collection", direction="credit",
            amount=Decimal("100.00"), description="Opening credit", reference_number="OPEN:100",
            occurred_at=datetime(2026, 7, 31, 12, tzinfo=timezone.utc),
        ),
        FarmerLedgerEntry(
            id="ledger-period", farmer_id=farmer_id, transaction_type="payment", direction="debit",
            amount=Decimal("25.00"), description="Period payment", reference_number="PAY:25",
            occurred_at=datetime(2026, 8, 1, 12, tzinfo=timezone.utc),
        ),
        FarmerLedgerEntry(
            id="ledger-after", farmer_id=farmer_id, transaction_type="milk_collection", direction="credit",
            amount=Decimal("15.00"), description="Later credit", reference_number="LATER:15",
            occurred_at=datetime(2026, 8, 3, 12, tzinfo=timezone.utc),
        ),
    ])
    await db_session.commit()

    book = await service.passbook(db_session, farmer_id, date(2026, 8, 1), date(2026, 8, 2))
    assert book["opening_balance"] == "100.00"
    assert book["closing_balance"] == "75.00"
    assert len(book["entries"]) == 1
    assert book["entries"][0]["balance_after"] == "75.00"


@pytest.mark.asyncio
async def test_demo_login_persists_and_rotates_database_session(db_session, monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("VERCEL_ENV", "preview")
    monkeypatch.setattr(settings, "environment", "development")
    assert demo_auth_enabled()
    assert not _development_mode()

    db_session.add(AuthUser(
        id=DEMO_FARMER_USER_ID,
        identifier=DEMO_FARMER_IDENTIFIER,
        identifier_key=DEMO_FARMER_IDENTIFIER.casefold(),
        full_name=DEMO_FARMER_NAME,
        role="FARMER",
        mobile_number=DEMO_FARMER_MOBILE,
        mobile_key=_mobile_key(DEMO_FARMER_MOBILE),
        email=DEMO_FARMER_EMAIL,
        status="active",
        otp_consumed=True,
    ))
    await db_session.commit()

    issued = await demo_farmer_login(db_session)
    claims = decode_token(issued["access_token"])
    stored = await db_session.get(AuthSession, claims["jti"])
    assert stored is not None
    assert stored.user_id == DEMO_FARMER_USER_ID
    assert stored.refresh_token_hash != issued["refresh_token"]

    rotated = await refresh_session(issued["refresh_token"], db_session)
    assert rotated["access_token"]
    with pytest.raises(ValueError, match="Refresh session revoked"):
        await refresh_session(issued["refresh_token"], db_session)


@pytest.mark.asyncio
async def test_demo_login_is_disabled_in_production(db_session, monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("VERCEL_ENV", "production")
    monkeypatch.setattr(settings, "environment", "production")
    assert not demo_auth_enabled()
    with pytest.raises(ValueError, match="unavailable in this environment"):
        await demo_farmer_login(db_session)
