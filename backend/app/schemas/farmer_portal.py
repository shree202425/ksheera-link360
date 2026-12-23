from datetime import date, time
from pydantic import BaseModel, Field


class BankDetailsUpdate(BaseModel):
    bank_name: str = Field(min_length=2, max_length=120)
    account_holder: str = Field(min_length=2, max_length=120)
    account_last4: str = Field(pattern=r"^\d{4}$")
    ifsc: str = Field(pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$")


class FarmerSettingsUpdate(BaseModel):
    notification_preferences: dict[str, bool] | None = None
    ui_preferences: dict[str, str | bool] | None = None
    livestock_preferences: dict[str, bool] | None = None
    bank_details: BankDetailsUpdate | None = None


class CartItemInput(BaseModel):
    product_id: str
    quantity: int = Field(ge=1, le=99)


class CartUpdate(BaseModel):
    items: list[CartItemInput] = Field(max_length=30)


class FarmerOrderCreate(BaseModel):
    coupon_code: str | None = Field(default=None, max_length=32)
    idempotency_key: str = Field(min_length=12, max_length=100)


class FarmerAppointmentCreate(BaseModel):
    livestock_id: str
    appointment_type: str = Field(min_length=3, max_length=80)
    appointment_date: date
    start_time: time
    issue_description: str = Field(min_length=5, max_length=1000)


class FarmerAppointmentReschedule(BaseModel):
    appointment_date: date
    start_time: time


class SupportTicketCreate(BaseModel):
    category: str = Field(min_length=2, max_length=48)
    subject: str = Field(min_length=3, max_length=160)
    description: str = Field(min_length=10, max_length=3000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    conversation_id: str | None = None


class FeatureFeedbackCreate(BaseModel):
    feature_name: str = Field(min_length=2, max_length=100)
    message: str = Field(min_length=5, max_length=1000)
