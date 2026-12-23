from datetime import datetime
from uuid import uuid4
from app.schemas.farmer import RateCreate, RateRecord
from app.services.milk_collection_service import milk_collection_service

class MilkRateService:
    def __init__(self): self.rates: dict[str, RateRecord] = {}
    def create(self, item: RateCreate):
        record=RateRecord(**item.model_dump(), id=str(uuid4())); self.rates[record.id]=record; return record
    def current(self):
        return max(self.rates.values(), key=lambda x:x.effective_from, default=None)
milk_rate_service=MilkRateService()

def passbook(farmer_id: str):
    return milk_collection_service.list(farmer_id, 1, 10000)[0]

def receipt(collection_id: str):
    return milk_collection_service.records.get(collection_id)
