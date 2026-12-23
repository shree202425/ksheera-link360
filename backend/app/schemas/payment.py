from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from pydantic import BaseModel, Field, ConfigDict

class PaymentStatus(StrEnum):
    PENDING='pending'; PROCESSING='processing'; APPROVED='approved'; TRANSFERRED='transferred'; COMPLETED='completed'; FAILED='failed'; CANCELLED='cancelled'
class DeductionType(StrEnum):
    FEED='feed'; VETERINARY='veterinary'; INSEMINATION='artificial_insemination'; MEDICINE='medicine'; EQUIPMENT='equipment'; PRODUCT='product_purchase'; ADVANCE='cash_advance'; OTHER='other'
class AdvanceStatus(StrEnum):
    REQUESTED='requested'; APPROVED='approved'; DISBURSED='disbursed'; PARTIALLY_RECOVERED='partially_recovered'; FULLY_RECOVERED='fully_recovered'; REJECTED='rejected'
class SettlementCycle(StrEnum):
    TEN_DAYS='10_days'; FIFTEEN_DAYS='15_days'; MONTHLY='monthly'
class PageParams(BaseModel):
    page:int=Field(1,ge=1); page_size:int=Field(20,ge=1,le=100); sort_by:str='created_at'; sort_order:str=Field('desc',pattern='^(asc|desc)$')
class DeductionBase(BaseModel):
    type: DeductionType; description:str=Field(min_length=1,max_length=500); amount:Decimal=Field(gt=0,max_digits=14,decimal_places=2); occurred_on:date; reference_number:str|None=None
class DeductionCreate(DeductionBase): farmer_id:str|None=None
class DeductionUpdate(BaseModel): status:str|None=None; description:str|None=None; amount:Decimal|None=Field(default=None,gt=0,max_digits=14,decimal_places=2)
class DeductionResponse(DeductionBase):
    model_config=ConfigDict(from_attributes=True)
    id:str; farmer_id:str; status:str='active'; created_by:str; created_at:datetime
class CashAdvanceCreate(BaseModel): amount:Decimal=Field(gt=0,max_digits=14,decimal_places=2); reason:str=Field(min_length=1,max_length=500); recovery_amount:Decimal|None=Field(default=None,gt=0,max_digits=14,decimal_places=2)
class CashAdvanceStatusUpdate(BaseModel): status:AdvanceStatus
class CashAdvanceResponse(CashAdvanceCreate):
    id:str; farmer_id:str; outstanding_balance:Decimal; status:AdvanceStatus; reference_number:str; issued_at:datetime
class SettlementPreviewRequest(BaseModel): period_start:date; period_end:date; farmer_id:str|None=None
class SettlementResponse(BaseModel):
    id:str; farmer_id:str; period_start:date; period_end:date; gross_earnings:Decimal; total_deductions:Decimal; net_payable:Decimal; status:PaymentStatus; payment_reference:str|None=None; settlement_date:datetime|None=None
class PaymentResponse(SettlementResponse): payment_type:str='milk'; created_at:datetime
class TransactionResponse(BaseModel): id:str; farmer_id:str; type:str; amount:Decimal; occurred_at:datetime; reference:str; status:str; description:str
class PaymentDashboard(BaseModel): total_milk_earnings:Decimal; current_balance:Decimal; pending_payments:Decimal; completed_payments:Decimal; total_deductions:Decimal; cash_advances:Decimal; upcoming_settlement_date:date|None; last_payment:PaymentResponse|None; last_payment_amount:Decimal; earnings_trend:list[dict]; payment_trend:list[dict]; deduction_trend:list[dict]; monthly_earnings:list[dict]
class PaymentReceipt(BaseModel): farmer_id:str; farmer_name:str; payment_period:str; total_milk_quantity:Decimal; gross_earnings:Decimal; deductions:list[DeductionResponse]; total_deductions:Decimal; net_payable:Decimal; settlement_date:datetime|None; payment_reference:str|None; status:PaymentStatus; dairy_society:str
class AnalyticsResponse(BaseModel): daily:list[dict]; monthly:list[dict]; annual:list[dict]; pending:Decimal; completed:Decimal; failed:Decimal; total_deductions:Decimal; total_advances:Decimal; net_payments:Decimal
class SettlementCycleResponse(BaseModel): cycle:SettlementCycle
class PagedPayments(BaseModel): items:list[PaymentResponse]; page:int; page_size:int; total:int
class PagedDeductions(BaseModel): items:list[DeductionResponse]; page:int; page_size:int; total:int
class PagedTransactions(BaseModel): items:list[TransactionResponse]; page:int; page_size:int; total:int
class PagedSettlements(BaseModel): items:list[SettlementResponse]; page:int; page_size:int; total:int
