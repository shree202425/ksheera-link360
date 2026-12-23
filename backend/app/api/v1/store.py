from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.dependencies.auth import get_current_active_user, require_roles
from app.schemas.store import *
from app.services.store_service import store_service, money

router=APIRouter(tags=['Product Store','Coupons'])
staff=Depends(require_roles('super_admin','state_admin','society_admin','insurance_officer'))

def fail(exc): raise HTTPException(status_code=404 if isinstance(exc,KeyError) else 400,detail=str(exc))

@router.get('/product-categories')
async def categories(): return store_service.list_categories()
@router.get('/product-categories/{category_id}')
async def category(category_id:str):
    if category_id not in store_service.categories: raise HTTPException(404,'Category not found')
    return store_service.categories[category_id]
@router.post('/product-categories',dependencies=[staff],status_code=201)
async def create_category(payload:CategoryCreate): return store_service.create_category(payload)
@router.put('/product-categories/{category_id}',dependencies=[staff])
async def update_category(category_id:str,payload:CategoryCreate):
    if category_id not in store_service.categories: raise HTTPException(404,'Category not found')
    store_service.categories[category_id]=store_service.categories[category_id].model_copy(update=payload.model_dump()); return store_service.categories[category_id]
@router.patch('/product-categories/{category_id}/status',dependencies=[staff])
async def category_status(category_id:str,payload:ProductStatusUpdate):
    if category_id not in store_service.categories: raise HTTPException(404,'Category not found')
    store_service.categories[category_id]=store_service.categories[category_id].model_copy(update={'status':payload.status}); return store_service.categories[category_id]

@router.get('/products')
async def products(search:str|None=None,category_id:str|None=None,available:bool|None=None,low_stock:bool=False,page:int=Query(1,ge=1),page_size:int=Query(20,ge=1,le=100)):
    items,total=store_service.list_products(search,category_id,available,low_stock,page,page_size); return {'items':items,'page':page,'page_size':page_size,'total':total}
@router.get('/products/{product_id}')
async def product(product_id:str):
    try:return store_service.get_product(product_id)
    except KeyError as e: fail(e)
@router.post('/products',dependencies=[staff],status_code=201)
async def create_product(payload:ProductCreate):
    try:return store_service.create_product(payload)
    except ValueError as e: fail(e)
@router.put('/products/{product_id}',dependencies=[staff])
async def update_product(product_id:str,payload:ProductCreate):
    try:
        p=store_service.get_product(product_id); updated=p.model_copy(update=payload.model_dump()); store_service.products[product_id]=updated; return updated
    except (KeyError,ValueError) as e: fail(e)
@router.patch('/products/{product_id}/status',dependencies=[staff])
async def product_status(product_id:str,payload:ProductStatusUpdate):
    try:p=store_service.get_product(product_id)
    except KeyError as e: fail(e)
    store_service.products[product_id]=p.model_copy(update={'status':payload.status,'updated_at':__import__('datetime').datetime.utcnow()}); return store_service.products[product_id]

@router.get('/suppliers',dependencies=[staff])
async def suppliers(): return list(store_service.suppliers.values())
@router.get('/suppliers/{supplier_id}',dependencies=[staff])
async def supplier(supplier_id:str):
    if supplier_id not in store_service.suppliers: raise HTTPException(404,'Supplier not found')
    return store_service.suppliers[supplier_id]
@router.post('/suppliers',dependencies=[staff],status_code=201)
async def create_supplier(payload:SupplierCreate):
    sid=str(__import__('uuid').uuid4()); result=SupplierResponse(id=sid,created_at=__import__('datetime').datetime.utcnow(),**payload.model_dump()); store_service.suppliers[sid]=result; return result
@router.put('/suppliers/{supplier_id}',dependencies=[staff])
async def update_supplier(supplier_id:str,payload:SupplierCreate):
    if supplier_id not in store_service.suppliers: raise HTTPException(404,'Supplier not found')
    store_service.suppliers[supplier_id]=store_service.suppliers[supplier_id].model_copy(update=payload.model_dump()); return store_service.suppliers[supplier_id]
@router.patch('/suppliers/{supplier_id}/status',dependencies=[staff])
async def supplier_status(supplier_id:str,payload:ProductStatusUpdate):
    if supplier_id not in store_service.suppliers: raise HTTPException(404,'Supplier not found')
    store_service.suppliers[supplier_id]=store_service.suppliers[supplier_id].model_copy(update={'status':payload.status}); return store_service.suppliers[supplier_id]

@router.get('/inventory',dependencies=[staff])
async def inventory(): return list(store_service.products.values())
@router.get('/inventory/{product_id}',dependencies=[staff])
async def inventory_item(product_id:str): return await product(product_id)
@router.post('/inventory/stock-in',dependencies=[staff],status_code=201)
async def stock_in(payload:InventoryMovementCreate,user=Depends(get_current_active_user)):
    payload=payload.model_copy(update={'movement':InventoryMovement.STOCK_IN})
    try:return store_service.movement(user['id'],payload,user['id'])
    except (KeyError,ValueError) as e: fail(e)
@router.post('/inventory/stock-out',dependencies=[staff],status_code=201)
async def stock_out(payload:InventoryMovementCreate,user=Depends(get_current_active_user)):
    payload=payload.model_copy(update={'movement':InventoryMovement.STOCK_OUT})
    try:return store_service.movement(user['id'],payload,user['id'])
    except (KeyError,ValueError) as e: fail(e)
@router.get('/inventory/transactions',dependencies=[staff])
async def inventory_transactions(): return list(store_service.inventory_transactions.values())

@router.get('/cart')
async def get_cart(user=Depends(get_current_active_user)): return store_service.cart(user['id'])
@router.post('/cart/items')
async def add_cart(payload:CartItemCreate,user=Depends(get_current_active_user)):
    try:return store_service.add_cart(user['id'],payload)
    except (KeyError,ValueError) as e: fail(e)
@router.put('/cart/items/{item_id}')
async def update_cart(item_id:str,payload:CartItemUpdate,user=Depends(get_current_active_user)):
    item=store_service.carts.get(user['id'],{}).get(item_id)
    if not item: raise HTTPException(404,'Cart item not found')
    product=store_service.get_product(item['product_id'])
    if product.stock<payload.quantity: raise HTTPException(400,'Insufficient stock')
    item['quantity']=payload.quantity
    return store_service.cart(user['id'])
@router.delete('/cart')
async def clear_cart(user=Depends(get_current_active_user)): store_service.carts[user['id']]={}; return store_service.cart(user['id'])
@router.delete('/cart/items/{item_id}')
async def remove_cart(item_id:str,user=Depends(get_current_active_user)):
    store_service.carts.get(user['id'],{}).pop(item_id,None); return store_service.cart(user['id'])

@router.post('/store/checkout/preview')
async def checkout_preview(payload:CheckoutPreviewRequest,user=Depends(get_current_active_user)):
    c=store_service.cart(user['id']); discount=money(c.subtotal*Decimal('.10')) if payload.coupon_code else Decimal('0'); tax=money((c.subtotal-discount)*Decimal('.05')); return {'subtotal':c.subtotal,'discount':discount,'tax':tax,'total':money(c.subtotal-discount+tax)}
@router.post('/store/checkout',status_code=201)
async def checkout(payload:PurchaseCreate,user=Depends(get_current_active_user)):
    try:return store_service.checkout(user['id'],payload)
    except ValueError as e: fail(e)
@router.get('/purchases')
async def purchases(user=Depends(get_current_active_user)): return [x for x in store_service.purchases.values() if x.farmer_id==user['id']]
@router.get('/farmers/me/purchases')
async def my_purchases(user=Depends(get_current_active_user)): return [x for x in store_service.purchases.values() if x.farmer_id==user['id']]
@router.get('/purchases/{purchase_id}')
async def purchase(purchase_id:str,user=Depends(get_current_active_user)):
    p=store_service.purchases.get(purchase_id)
    if not p or (p.farmer_id!=user['id'] and user['role'] not in ('super_admin','state_admin','society_admin')): raise HTTPException(404,'Purchase not found')
    return p
@router.post('/purchases/{purchase_id}/return',status_code=201)
async def request_return(purchase_id:str,payload:ReturnCreate,user=Depends(get_current_active_user)):
    p=store_service.purchases.get(purchase_id)
    if not p or p.farmer_id!=user['id']: raise HTTPException(404,'Purchase not found')
    rid=str(__import__('uuid').uuid4()); result=ReturnResponse(id=rid,purchase_id=purchase_id,status='requested',reason=payload.reason,items=payload.items,created_at=__import__('datetime').datetime.utcnow()); store_service.returns[rid]=result; return result
@router.get('/returns',dependencies=[staff])
async def returns(): return list(store_service.returns.values())
@router.get('/returns/{return_id}',dependencies=[staff])
async def get_return(return_id:str):
    if return_id not in store_service.returns: raise HTTPException(404,'Return not found')
    return store_service.returns[return_id]

@router.get('/coupons')
async def coupons(user=Depends(get_current_active_user)): return list(store_service.coupons.values())
@router.get('/farmers/me/coupons')
async def my_coupons(user=Depends(get_current_active_user)): return [x for x in store_service.coupons.values() if not x.farmer_id or x.farmer_id==user['id']]
@router.post('/coupons',dependencies=[staff],status_code=201)
async def create_coupon(payload:CouponCreate,user=Depends(get_current_active_user)): return store_service.create_coupon(payload,user['id'])
@router.get('/coupons/{coupon_id}')
async def coupon(coupon_id:str):
    if coupon_id not in store_service.coupons: raise HTTPException(404,'Coupon not found')
    return store_service.coupons[coupon_id]
@router.put('/coupons/{coupon_id}',dependencies=[staff])
async def update_coupon(coupon_id:str,payload:CouponCreate):
    if coupon_id not in store_service.coupons: raise HTTPException(404,'Coupon not found')
    store_service.coupons[coupon_id]=store_service.coupons[coupon_id].model_copy(update=payload.model_dump()); return store_service.coupons[coupon_id]
@router.patch('/coupons/{coupon_id}/status',dependencies=[staff])
async def coupon_status(coupon_id:str,payload:ProductStatusUpdate):
    if coupon_id not in store_service.coupons: raise HTTPException(404,'Coupon not found')
    if payload.status not in (CouponStatus.AVAILABLE,CouponStatus.CANCELLED): raise HTTPException(400,'Invalid coupon status')
    store_service.coupons[coupon_id]=store_service.coupons[coupon_id].model_copy(update={'status':payload.status}); return store_service.coupons[coupon_id]
@router.post('/coupons/{coupon_id}/redeem')
async def redeem_coupon(coupon_id:str,user=Depends(get_current_active_user)):
    try:return store_service.redeem(user['id'],coupon_id)
    except ValueError as e: fail(e)
@router.get('/store/analytics',dependencies=[staff])
async def analytics():
    ps=list(store_service.purchases.values()); total=sum((p.total for p in ps),Decimal('0')); return AnalyticsResponse(total_sales=total,today_sales=sum((p.total for p in ps if p.created_at.date()==date.today()),Decimal('0')),monthly_sales=total,top_products=[],low_stock_products=[p.model_dump() for p in store_service.products.values() if p.stock<=p.minimum_stock],category_performance=[],payment_methods=[],milk_payment_deductions=sum((p.total for p in ps if p.payment_method==PaymentMethod.MILK_PAYMENT),Decimal('0')),purchase_trends=[])
