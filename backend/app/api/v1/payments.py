from datetime import date, datetime
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.payment import *
from app.services.farmer_portal_service import _payment_dict, farmer_portal_service
from app.services.payment_service import payment_service

router=APIRouter(prefix='/payments',tags=['Payments','Settlements','Transactions','Receipts'])
auxiliary_router=APIRouter(tags=['Deductions','Cash Advances','Transactions','Payment Settings'])
def farmer(user): return user['id']
def paged(items, page_number, page_size, total, model): return model(items=items,page=page_number,page_size=page_size,total=total)

@router.get('/dashboard',response_model=PaymentDashboard)
async def dashboard(user=Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    if user['role'] != 'farmer':
        return payment_service.dashboard(farmer(user))
    summary = await farmer_portal_service.dashboard(db, user)
    payments = await farmer_portal_service.list_payments(db, user['id'])
    reports = await farmer_portal_service.reports(db, user['id'])
    completed = [item for item in payments if item.status == 'completed']
    deductions = sum((Decimal(item.total_deductions) for item in payments), Decimal('0'))
    last = completed[0] if completed else None
    monthly = reports['monthly']
    return PaymentDashboard(
        total_milk_earnings=Decimal(summary['total_earnings']),
        current_balance=Decimal(summary['pending_amount']),
        pending_payments=Decimal(summary['pending_amount']),
        completed_payments=Decimal(summary['paid_amount']),
        total_deductions=deductions,
        cash_advances=Decimal('0'),
        upcoming_settlement_date=None,
        last_payment=PaymentResponse(**_payment_dict(last)) if last else None,
        last_payment_amount=Decimal(last.net_payable) if last else Decimal('0'),
        earnings_trend=monthly,
        payment_trend=[{'month': item.period_end.strftime('%Y-%m'), 'amount': str(item.net_payable), 'status': item.status} for item in payments],
        deduction_trend=[],
        monthly_earnings=monthly,
    )

@router.get('',response_model=PagedPayments)
async def payments(page:int=Query(1,ge=1),page_size:int=Query(20,ge=1,le=100),status:str|None=None,user=Depends(get_current_active_user),db:AsyncSession=Depends(get_db)):
    if user['role'] == 'farmer':
        values = await farmer_portal_service.list_payments(db, farmer(user), status)
        start = (page - 1) * page_size
        return PagedPayments(items=[PaymentResponse(**_payment_dict(item)) for item in values[start:start+page_size]],page=page,page_size=page_size,total=len(values))
    items,total=payment_service.list_payments(farmer(user),page,page_size); items=[x for x in items if not status or x.status==status]; return paged(items,page,page_size,total,PagedPayments)
@router.get('/{payment_id}',response_model=PaymentResponse)
async def payment(payment_id:str,user=Depends(get_current_active_user),db:AsyncSession=Depends(get_db)):
    if user['role'] == 'farmer':
        item = await farmer_portal_service.payment(db, farmer(user), payment_id)
        if not item: raise HTTPException(404,'Payment not found')
        return PaymentResponse(**_payment_dict(item))
    item=payment_service.payments.get(payment_id)
    if not item or item.farmer_id!=farmer(user): raise HTTPException(404,'Payment not found')
    return item
@router.get('/{payment_id}/receipt',response_model=PaymentReceipt)
async def receipt(payment_id:str,user=Depends(get_current_active_user),db:AsyncSession=Depends(get_db)):
    if user['role'] == 'farmer':
        profile = await farmer_portal_service.profile(db, user)
        result = await farmer_portal_service.payment_receipt(db, farmer(user), payment_id, profile['full_name'], profile['society'])
        if not result: raise HTTPException(404,'Payment not found')
        return PaymentReceipt(**result)
    item=payment_service.payments.get(payment_id)
    if not item or item.farmer_id!=farmer(user): raise HTTPException(404,'Payment not found')
    ds=payment_service.deductions_for(farmer(user),item.period_start,item.period_end); return PaymentReceipt(farmer_id=item.farmer_id,farmer_name='Farmer',payment_period=f'{item.period_start} to {item.period_end}',total_milk_quantity=0,gross_earnings=item.gross_earnings,deductions=ds,total_deductions=item.total_deductions,net_payable=item.net_payable,settlement_date=item.settlement_date,payment_reference=item.payment_reference,status=item.status,dairy_society='KsheeraLink Society')
@router.patch('/{payment_id}/demo-complete',response_model=PaymentResponse)
async def complete_demo_payment(payment_id:str,user=Depends(require_roles('farmer')),db:AsyncSession=Depends(get_db)):
    try:
        item = await farmer_portal_service.complete_simulated_payment(db, user['id'], payment_id)
        return PaymentResponse(**_payment_dict(item))
    except LookupError as exc:
        raise HTTPException(404, str(exc)) from None
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from None

@router.post('/settlements/preview',response_model=dict)
async def preview(payload:SettlementPreviewRequest,user=Depends(get_current_active_user)):
    farmer_id = farmer(user) if user['role'] == 'farmer' else payload.farmer_id or farmer(user)
    return payment_service.preview(farmer_id,payload.period_start,payload.period_end)
@router.post('/settlements',response_model=PaymentResponse)
async def settle(payload:SettlementPreviewRequest,user=Depends(require_roles('super_admin','society_admin','state_admin'))): return payment_service.create_settlement(payload.farmer_id or farmer(user),payload.period_start,payload.period_end)
@router.get('/settlements',response_model=PagedSettlements)
async def settlements(page:int=Query(1,ge=1),page_size:int=Query(20,ge=1,le=100),user=Depends(get_current_active_user)):
    items,total=payment_service.list_payments(farmer(user),page,page_size); return paged(items,page,page_size,total,PagedSettlements)

@auxiliary_router.get('/farmers/me/payments',response_model=PagedPayments)
async def farmer_payments(page:int=Query(1,ge=1),page_size:int=Query(20,ge=1,le=100),user=Depends(get_current_active_user),db:AsyncSession=Depends(get_db)):
    if user['role'] == 'farmer':
        values = await farmer_portal_service.list_payments(db, farmer(user))
        start = (page - 1) * page_size
        return PagedPayments(items=[PaymentResponse(**_payment_dict(item)) for item in values[start:start+page_size]],page=page,page_size=page_size,total=len(values))
    items,total=payment_service.list_payments(farmer(user),page,page_size); return paged(items,page,page_size,total,PagedPayments)
@auxiliary_router.get('/deductions',response_model=PagedDeductions)
async def deductions(page:int=1,page_size:int=20,user=Depends(get_current_active_user)):
    values=payment_service.deductions_for(farmer(user)); start=(page-1)*page_size; return page(values[start:start+page_size],page,page_size,len(values),PagedDeductions)
@auxiliary_router.post('/deductions',response_model=DeductionResponse)
async def create_deduction(payload:DeductionCreate,user=Depends(require_roles('super_admin','society_admin','state_admin'))):
    now=datetime.utcnow(); item=DeductionResponse(id=str(__import__('uuid').uuid4()),farmer_id=payload.farmer_id or user['id'],created_by=user['id'],created_at=now,**payload.model_dump(exclude={'farmer_id'})); payment_service.deductions[item.id]=item; return item
@auxiliary_router.get('/cash-advances',response_model=list[CashAdvanceResponse])
async def advances(user=Depends(get_current_active_user)): return payment_service.advances_for(farmer(user))
@auxiliary_router.post('/cash-advances',response_model=CashAdvanceResponse)
async def create_advance(payload:CashAdvanceCreate,user=Depends(get_current_active_user)):
    now=datetime.utcnow(); item=CashAdvanceResponse(id=str(__import__('uuid').uuid4()),farmer_id=user['id'],outstanding_balance=payload.amount,status=AdvanceStatus.REQUESTED,reference_number=f'ADV-{now:%Y%m%d%H%M%S}',issued_at=now,**payload.model_dump()); payment_service.advances[item.id]=item; return item
@auxiliary_router.get('/transactions',response_model=PagedTransactions)
async def transactions(page:int=1,page_size:int=20,user=Depends(get_current_active_user)):
    values=[x for x in payment_service.transactions.values() if x.farmer_id==farmer(user)]; start=(page-1)*page_size; return page(values[start:start+page_size],page,page_size,len(values),PagedTransactions)
@auxiliary_router.get('/payment-settings/settlement-cycle',response_model=SettlementCycleResponse)
async def get_cycle(user=Depends(get_current_active_user)): return SettlementCycleResponse(cycle=payment_service.settlement_cycle)
@auxiliary_router.put('/payment-settings/settlement-cycle',response_model=SettlementCycleResponse)
async def set_cycle(payload:SettlementCycleResponse,user=Depends(require_roles('super_admin','state_admin'))): payment_service.settlement_cycle=payload.cycle; return payload
