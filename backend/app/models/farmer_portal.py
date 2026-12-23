from datetime import date, datetime, time
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Index,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class FarmerProfileRecord(Base):
    __tablename__ = "kl_farmer_profiles"
    __table_args__ = (Index("ix_kl_farmer_profiles_society", "society_id"),)

    user_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    village: Mapped[str | None] = mapped_column(String(160))
    taluk: Mapped[str | None] = mapped_column(String(160))
    district: Mapped[str | None] = mapped_column(String(160))
    society_id: Mapped[str] = mapped_column(String(40), nullable=False)
    society_name: Mapped[str] = mapped_column(String(160), nullable=False)
    collection_center_id: Mapped[str] = mapped_column(String(40), nullable=False)
    collection_center: Mapped[str] = mapped_column(String(160), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"), onupdate=text("CURRENT_TIMESTAMP"))


class FarmerSettingsRecord(Base):
    __tablename__ = "kl_farmer_settings"

    user_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    notification_preferences: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict, server_default=text("'{}'"))
    ui_preferences: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict, server_default=text("'{}'"))
    livestock_preferences: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict, server_default=text("'{}'"))
    bank_details: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict, server_default=text("'{}'"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"), onupdate=text("CURRENT_TIMESTAMP"))


class FarmerCollectionRecord(Base):
    __tablename__ = "kl_farmer_collections"
    __table_args__ = (
        UniqueConstraint("farmer_id", "collection_center_id", "collection_date", "session", name="uq_kl_farmer_collection_slot"),
        UniqueConstraint("collection_number", name="uq_kl_farmer_collection_number"),
        UniqueConstraint("receipt_id", name="uq_kl_farmer_collection_receipt"),
        CheckConstraint("session IN ('morning', 'evening')", name="ck_kl_farmer_collection_session"),
        CheckConstraint("milk_type IN ('cow', 'buffalo')", name="ck_kl_farmer_collection_milk_type"),
        CheckConstraint("quantity_litres > 0", name="ck_kl_farmer_collection_quantity"),
        Index("ix_kl_farmer_collections_owner_date", "farmer_id", "collection_date"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    collection_number: Mapped[str] = mapped_column(String(64), nullable=False)
    receipt_id: Mapped[str] = mapped_column(String(64), nullable=False)
    sample_number: Mapped[int] = mapped_column(Integer, nullable=False)
    collection_center_id: Mapped[str] = mapped_column(String(40), nullable=False)
    collection_center: Mapped[str] = mapped_column(String(160), nullable=False)
    collected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    collection_date: Mapped[date] = mapped_column(Date, nullable=False)
    session: Mapped[str] = mapped_column(String(16), nullable=False)
    milk_type: Mapped[str] = mapped_column(String(16), nullable=False, server_default="cow")
    quantity_litres: Mapped[Decimal] = mapped_column(Numeric(10, 3), nullable=False)
    fat_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    snf_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    clr: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    rate_per_litre: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    collection_mode: Mapped[str] = mapped_column(String(16), nullable=False, server_default="automatic")
    edited: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="recorded")
    quality_status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="passed")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


class FarmerPaymentRecord(Base):
    __tablename__ = "kl_farmer_payments"
    __table_args__ = (
        UniqueConstraint("payment_reference", name="uq_kl_farmer_payment_reference"),
        Index("ix_kl_farmer_payments_owner_period", "farmer_id", "period_start", "period_end"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    payment_reference: Mapped[str] = mapped_column(String(80), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    gross_earnings: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    total_deductions: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default="0")
    net_payable: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="pending")
    payment_method: Mapped[str] = mapped_column(String(32), nullable=False, server_default="simulated")
    simulated: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    settlement_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


class FarmerLedgerEntry(Base):
    __tablename__ = "kl_farmer_ledger_entries"
    __table_args__ = (
        UniqueConstraint("reference_number", name="uq_kl_farmer_ledger_reference"),
        CheckConstraint("direction IN ('credit', 'debit')", name="ck_kl_farmer_ledger_direction"),
        CheckConstraint("amount >= 0", name="ck_kl_farmer_ledger_amount"),
        Index("ix_kl_farmer_ledger_owner_date", "farmer_id", "occurred_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    transaction_type: Mapped[str] = mapped_column(String(32), nullable=False)
    direction: Mapped[str] = mapped_column(String(8), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    description: Mapped[str] = mapped_column(String(240), nullable=False)
    reference_number: Mapped[str] = mapped_column(String(100), nullable=False)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)


class FarmerProductRecord(Base):
    __tablename__ = "kl_farmer_products"
    __table_args__ = (
        UniqueConstraint("sku", name="uq_kl_farmer_product_sku"),
        CheckConstraint("price > 0", name="ck_kl_farmer_product_price"),
        CheckConstraint("stock >= 0", name="ck_kl_farmer_product_stock"),
        Index("ix_kl_farmer_products_category_status", "category", "status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    sku: Mapped[str] = mapped_column(String(64), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    image_url: Mapped[str | None] = mapped_column(Text)
    price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    stock: Mapped[int] = mapped_column(Integer, nullable=False)
    unit: Mapped[str] = mapped_column(String(40), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="active")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"), onupdate=text("CURRENT_TIMESTAMP"))


class FarmerCouponRecord(Base):
    __tablename__ = "kl_farmer_coupons"
    __table_args__ = (
        UniqueConstraint("code", name="uq_kl_farmer_coupon_code"),
        CheckConstraint("discount_value > 0", name="ck_kl_farmer_coupon_discount"),
        CheckConstraint("minimum_order >= 0", name="ck_kl_farmer_coupon_minimum"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    code: Mapped[str] = mapped_column(String(32), nullable=False)
    description: Mapped[str] = mapped_column(String(240), nullable=False)
    discount_type: Mapped[str] = mapped_column(String(16), nullable=False)
    discount_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    minimum_order: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default="0")
    starts_on: Mapped[date] = mapped_column(Date, nullable=False)
    ends_on: Mapped[date] = mapped_column(Date, nullable=False)
    usage_limit: Mapped[int | None] = mapped_column(Integer)
    redeemed_count: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="active")


class FarmerOrderRecord(Base):
    __tablename__ = "kl_farmer_orders"
    __table_args__ = (
        UniqueConstraint("farmer_id", "idempotency_key", name="uq_kl_farmer_order_idempotency"),
        UniqueConstraint("order_number", name="uq_kl_farmer_order_number"),
        Index("ix_kl_farmer_orders_owner_created", "farmer_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    order_number: Mapped[str] = mapped_column(String(64), nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(100), nullable=False)
    coupon_code: Mapped[str | None] = mapped_column(String(32))
    subtotal: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    discount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    tax: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="confirmed")
    payment_status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="simulated")
    simulated: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


class FarmerOrderItemRecord(Base):
    __tablename__ = "kl_farmer_order_items"
    __table_args__ = (Index("ix_kl_farmer_order_items_order", "order_id"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    order_id: Mapped[str] = mapped_column(String(36), nullable=False)
    product_id: Mapped[str] = mapped_column(String(36), nullable=False)
    product_name: Mapped[str] = mapped_column(String(160), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)


class FarmerCartItemRecord(Base):
    __tablename__ = "kl_farmer_cart_items"
    __table_args__ = (
        UniqueConstraint("farmer_id", "product_id", name="uq_kl_farmer_cart_product"),
        CheckConstraint("quantity > 0", name="ck_kl_farmer_cart_quantity"),
        Index("ix_kl_farmer_cart_owner", "farmer_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    product_id: Mapped[str] = mapped_column(String(36), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"), onupdate=text("CURRENT_TIMESTAMP"))


class FarmerLivestockRecord(Base):
    __tablename__ = "kl_farmer_livestock"
    __table_args__ = (
        UniqueConstraint("farmer_id", "tag_number", name="uq_kl_farmer_livestock_tag"),
        Index("ix_kl_farmer_livestock_owner", "farmer_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    tag_number: Mapped[str] = mapped_column(String(40), nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    species: Mapped[str] = mapped_column(String(32), nullable=False)
    breed: Mapped[str] = mapped_column(String(80), nullable=False)
    age_years: Mapped[Decimal | None] = mapped_column(Numeric(4, 1))
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="active")


class FarmerAppointmentRecord(Base):
    __tablename__ = "kl_farmer_appointments"
    __table_args__ = (Index("ix_kl_farmer_appointments_owner_date", "farmer_id", "appointment_date"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    livestock_id: Mapped[str] = mapped_column(String(36), nullable=False)
    livestock_tag: Mapped[str] = mapped_column(String(40), nullable=False)
    livestock_name: Mapped[str] = mapped_column(String(100), nullable=False)
    appointment_type: Mapped[str] = mapped_column(String(80), nullable=False)
    appointment_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    issue_description: Mapped[str] = mapped_column(Text, nullable=False)
    doctor_name: Mapped[str | None] = mapped_column(String(160))
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="requested")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"), onupdate=text("CURRENT_TIMESTAMP"))


class FarmerNotificationRecord(Base):
    __tablename__ = "kl_farmer_notifications"
    __table_args__ = (Index("ix_kl_farmer_notifications_owner_created", "farmer_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(String(1000), nullable=False)
    related_type: Mapped[str | None] = mapped_column(String(40))
    related_id: Mapped[str | None] = mapped_column(String(64))
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


class FarmerSupportTicketRecord(Base):
    __tablename__ = "kl_farmer_support_tickets"
    __table_args__ = (
        UniqueConstraint("reference", name="uq_kl_farmer_support_reference"),
        Index("ix_kl_farmer_support_owner_created", "farmer_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    reference: Mapped[str] = mapped_column(String(48), nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    subject: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="open")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


class FarmerNewsRecord(Base):
    __tablename__ = "kl_farmer_news"
    __table_args__ = (Index("ix_kl_farmer_news_published", "published_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    published_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    issuing_organization: Mapped[str] = mapped_column(String(160), nullable=False)
    source_label: Mapped[str] = mapped_column(String(160), nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="published")


class FarmerSchemeRecord(Base):
    __tablename__ = "kl_farmer_schemes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    eligibility: Mapped[str] = mapped_column(Text, nullable=False)
    benefits: Mapped[str] = mapped_column(Text, nullable=False)
    required_documents: Mapped[list] = mapped_column(JSON, nullable=False, default=list, server_default=text("'[]'"))
    application_procedure: Mapped[str] = mapped_column(Text, nullable=False)
    source_label: Mapped[str] = mapped_column(String(160), nullable=False)
    official_url: Mapped[str | None] = mapped_column(Text)
    deadline: Mapped[date | None] = mapped_column(Date)
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="published")


class FarmerChatMessageRecord(Base):
    __tablename__ = "kl_farmer_chat_messages"
    __table_args__ = (Index("ix_kl_farmer_chat_owner_created", "farmer_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    conversation_id: Mapped[str] = mapped_column(String(36), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))


class FarmerFeedbackRecord(Base):
    __tablename__ = "kl_farmer_feedback"
    __table_args__ = (Index("ix_kl_farmer_feedback_owner_created", "farmer_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    farmer_id: Mapped[str] = mapped_column(String(36), nullable=False)
    feature_name: Mapped[str] = mapped_column(String(100), nullable=False)
    message: Mapped[str] = mapped_column(String(1000), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default="received")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))
