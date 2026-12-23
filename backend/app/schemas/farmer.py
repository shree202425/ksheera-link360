from datetime import date as Date, datetime
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict

class FarmerProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    farmer_id: str
    full_name: str
    mobile_number: str
    email: str | None = None
    village: str | None = None
    taluk: str | None = None
    district: str | None = None
    society: str | None = None
    collection_center: str | None = None
    preferred_language: str = 'en'
    status: str = 'active'

class FarmerUpdate(BaseModel):
    full_name: str | None = Field(None, min_length=2, max_length=160)
    email: str | None = None
    preferred_language: str | None = Field(None, pattern='^(en|kn|hi|ta|te)$')
    village: str | None = Field(None, max_length=160)
    taluk: str | None = Field(None, max_length=160)
    district: str | None = Field(None, max_length=160)
    address: str | None = Field(None, max_length=500)

class CollectionCreate(BaseModel):
    farmer_id: str | None = None
    collection_center_id: str
    collected_at: datetime
    session: str
    milk_type: str = Field(default='cow', pattern='^(cow|buffalo)$')
    quantity_litres: Decimal = Field(gt=0, le=10000)
    fat_percent: Decimal = Field(ge=0, le=100)
    snf_percent: Decimal = Field(ge=0, le=100)
    clr: Decimal = Field(ge=0)

class CollectionUpdate(BaseModel):
    quantity_litres: Decimal | None = Field(None, gt=0)
    fat_percent: Decimal | None = Field(None, ge=0, le=100)
    snf_percent: Decimal | None = Field(None, ge=0, le=100)
    clr: Decimal | None = Field(None, ge=0)
    status: str | None = None

class CollectionRecord(CollectionCreate):
    model_config = ConfigDict(from_attributes=True)
    id: str
    collection_number: str
    receipt_id: str
    sample_number: int
    collection_center: str
    rate_per_litre: Decimal
    total_amount: Decimal
    collection_mode: str
    edited: bool
    status: str
    quality_status: str

class RateCreate(BaseModel):
    union_id: str
    effective_from: datetime
    base_rate_per_litre: Decimal = Field(gt=0)
    fat_rate: Decimal = Field(ge=0)
    snf_rate: Decimal = Field(ge=0)

class RateRecord(RateCreate):
    id: str

class Pagination(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int

class CollectionList(BaseModel):
    success: bool = True
    data: list[CollectionRecord]
    pagination: Pagination

class Summary(BaseModel):
    date: Date | None = None
    morning_quantity: Decimal = 0
    evening_quantity: Decimal = 0
    total_quantity: Decimal = 0
    morning_amount: Decimal = 0
    evening_amount: Decimal = 0
    total_amount: Decimal = 0
    average_fat: Decimal = 0
    average_snf: Decimal = 0

class DocumentCreate(BaseModel):
    document_type: str
    file_url: str
    document_reference: str | None = None

class DocumentRecord(DocumentCreate):
    id: str
    created_at: datetime

class ReceiptRecord(BaseModel):
    receipt_id: str
    farmer: FarmerProfile
    collection: CollectionRecord
    payment_status: str
    transaction_reference: str
    dairy_name: str = 'KsheeraLink Dairy Union'
