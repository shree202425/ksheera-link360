from datetime import date, datetime
from decimal import Decimal
from uuid import uuid4
from app.schemas.farmer import CollectionCreate, CollectionUpdate, CollectionRecord, Summary

class DuplicateCollectionError(ValueError): pass
class MilkCollectionService:
    def __init__(self): self.records: dict[str, CollectionRecord] = {}
    def _rate(self, item: CollectionCreate) -> Decimal:
        return (Decimal('32') + item.fat_percent * Decimal('.4') + item.snf_percent * Decimal('.1')).quantize(Decimal('.0001'))
    def create(self, item: CollectionCreate, farmer_id: str) -> CollectionRecord:
        if item.session not in ('morning','evening'): raise ValueError('Session must be morning or evening')
        if any(x.farmer_id == farmer_id and x.collection_center_id == item.collection_center_id and x.collected_at.date() == item.collected_at.date() and x.session == item.session for x in self.records.values()): raise DuplicateCollectionError('Duplicate collection for farmer, center, date, and session')
        rate = self._rate(item); total = (item.quantity_litres * rate).quantize(Decimal('.01'))
        record_id = str(uuid4())
        record = CollectionRecord(**item.model_dump(), farmer_id=farmer_id, id=record_id, collection_number=f'COL-{datetime.now():%Y%m%d}-{len(self.records)+1:05d}', receipt_id=f'RCP-{record_id[:12].upper()}', sample_number=len(self.records)+1, collection_center=item.collection_center_id, rate_per_litre=rate, total_amount=total, collection_mode='manual', edited=False, status='recorded', quality_status='passed')
        self.records[record.id] = record; return record
    def list(self, farmer_id: str | None = None, page: int = 1, page_size: int = 20):
        values = [x for x in self.records.values() if not farmer_id or x.farmer_id == farmer_id]
        start=(page-1)*page_size; return values[start:start+page_size], len(values)
    def summary(self, farmer_id: str, requested: date | None = None) -> Summary:
        values=[x for x in self.records.values() if x.farmer_id == farmer_id and (requested is None or x.collected_at.date()==requested)]
        morning=[x for x in values if x.session=='morning']; evening=[x for x in values if x.session=='evening']
        q=lambda xs: sum((x.quantity_litres for x in xs), Decimal(0)); a=lambda xs: sum((x.total_amount for x in xs), Decimal(0))
        return Summary(date=requested, morning_quantity=q(morning), evening_quantity=q(evening), total_quantity=q(values), morning_amount=a(morning), evening_amount=a(evening), total_amount=a(values), average_fat=(sum((x.fat_percent for x in values), Decimal(0))/len(values) if values else 0), average_snf=(sum((x.snf_percent for x in values), Decimal(0))/len(values) if values else 0))

milk_collection_service = MilkCollectionService()
