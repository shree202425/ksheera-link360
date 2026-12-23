from datetime import date, datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4
from app.schemas.payment import *
from app.services.milk_collection_service import milk_collection_service

CENT=Decimal('0.01')
def money(value:Decimal)->Decimal: return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)

class PaymentCalculationService:
    def calculate(self, farmer_id:str, start:date, end:date, deductions:list[DeductionResponse], advances:list[CashAdvanceResponse]):
        collections=[x for x in milk_collection_service.records.values() if x.farmer_id==farmer_id and start<=x.collected_at.date()<=end and x.quality_status=='passed']
        gross=money(sum((x.total_amount for x in collections), Decimal('0')))
        total_deductions=money(sum((x.amount for x in deductions), Decimal('0')))
        advance_recovery=money(sum((min(x.outstanding_balance, x.recovery_amount or x.outstanding_balance) for x in advances if x.status in (AdvanceStatus.APPROVED,AdvanceStatus.DISBURSED,AdvanceStatus.PARTIALLY_RECOVERED)), Decimal('0')))
        total_deductions=money(total_deductions+advance_recovery)
        return {'gross':gross,'quantity':sum((x.quantity_litres for x in collections),Decimal('0')),'deductions':total_deductions,'net':max(Decimal('0'),money(gross-total_deductions)),'advance_recovery':advance_recovery}

class PaymentService:
    def __init__(self): self.payments={}; self.deductions={}; self.advances={}; self.transactions={}; self.settlement_cycle=SettlementCycle.TEN_DAYS
    def deductions_for(self, farmer_id,start=None,end=None): return [x for x in self.deductions.values() if x.farmer_id==farmer_id and (start is None or x.occurred_on>=start) and (end is None or x.occurred_on<=end)]
    def advances_for(self, farmer_id): return [x for x in self.advances.values() if x.farmer_id==farmer_id]
    def preview(self, farmer_id,start,end):
        calc=payment_calculation_service.calculate(farmer_id,start,end,self.deductions_for(farmer_id,start,end),self.advances_for(farmer_id)); return calc
    def create_settlement(self, farmer_id,start,end,idempotency_key=None):
        key=idempotency_key or f'{farmer_id}:{start}:{end}'
        if key in self.payments: return self.payments[key]
        calc=self.preview(farmer_id,start,end); now=datetime.utcnow(); pid=str(uuid4()); p=PaymentResponse(id=pid,farmer_id=farmer_id,period_start=start,period_end=end,gross_earnings=calc['gross'],total_deductions=calc['deductions'],net_payable=calc['net'],status=PaymentStatus.PENDING,payment_reference=f'PAY-{now:%Y%m%d}-{pid[:8].upper()}',settlement_date=None,payment_type='milk',created_at=now); self.payments[key]=p; self.payments[pid]=p; self.transactions[str(uuid4())]=TransactionResponse(id=str(uuid4()),farmer_id=farmer_id,type='settlement',amount=p.net_payable,occurred_at=now,reference=p.payment_reference,status='pending',description='Settlement created'); return p
    def list_payments(self, farmer_id, page=1,page_size=20):
        values=list({x.id:x for x in self.payments.values() if x.farmer_id==farmer_id}.values()); start=(page-1)*page_size; return values[start:start+page_size],len(values)
    def dashboard(self, farmer_id):
        payments,_=self.list_payments(farmer_id,1,100); total=sum((x.gross_earnings for x in payments),Decimal('0')); deductions=sum((x.total_deductions for x in payments),Decimal('0')); completed=sum((x.net_payable for x in payments if x.status==PaymentStatus.COMPLETED),Decimal('0')); pending=sum((x.net_payable for x in payments if x.status not in (PaymentStatus.COMPLETED,PaymentStatus.FAILED,PaymentStatus.CANCELLED)),Decimal('0')); last=max((x for x in payments if x.status==PaymentStatus.COMPLETED),key=lambda x:x.settlement_date or datetime.min,default=None); return PaymentDashboard(total_milk_earnings=total,current_balance=pending,pending_payments=pending,completed_payments=completed,total_deductions=deductions,cash_advances=sum((x.amount for x in self.advances_for(farmer_id)),Decimal('0')),upcoming_settlement_date=date.today()+timedelta(days=10),last_payment=last,last_payment_amount=last.net_payable if last else Decimal('0'),earnings_trend=[],payment_trend=[],deduction_trend=[],monthly_earnings=[])

payment_calculation_service=PaymentCalculationService(); payment_service=PaymentService()
