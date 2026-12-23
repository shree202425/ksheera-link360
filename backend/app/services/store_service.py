from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4
from app.schemas.store import *

CENT=Decimal('0.01')
def money(v:Decimal)->Decimal: return Decimal(v).quantize(CENT, rounding=ROUND_HALF_UP)

def _now(): return datetime.utcnow()

class StoreService:
    def __init__(self):
        now=_now(); self.categories={}; self.products={}; self.suppliers={}; self.carts={}; self.purchases={}; self.returns={}; self.coupons={}; self.inventory_transactions={}
        for name in ('Dairy Feed','Dairy Essentials','Veterinary Services'):
            cid=str(uuid4()); self.categories[cid]=CategoryResponse(id=cid,name=name,description=f'{name} for cooperative farmers',created_at=now)
        feeds=[('Cattle Feed','kg',42),('Mineral Mixture','kg',180),('Silage','kg',12),('Hay','bale',250),('Nutritional Supplements','pack',320),('Milking Equipment','unit',1250),('Buckets','unit',380),('Ropes','unit',160),('Medicines','pack',210),('Dairy Accessories','unit',450)]
        cats=list(self.categories)
        for i,(name,unit,price) in enumerate(feeds): self.create_product(ProductCreate(name=name,category_id=cats[0] if i<5 else cats[1],price=Decimal(price),unit=unit,stock=Decimal(100+i*10),minimum_stock=Decimal(20),sku=f'KMF-{i+1:04d}'))
    def create_category(self,x):
        cid=str(uuid4()); self.categories[cid]=CategoryResponse(id=cid,**x.model_dump(),created_at=_now()); return self.categories[cid]
    def list_categories(self,active=True): return [x for x in self.categories.values() if not active or x.status==ProductStatus.ACTIVE]
    def create_product(self,x):
        if x.category_id not in self.categories: raise ValueError('Category not found')
        now=_now(); pid=str(uuid4()); self.products[pid]=ProductResponse(id=pid,**x.model_dump(),created_at=now,updated_at=now); return self.products[pid]
    def list_products(self,search=None,category_id=None,available=None,low_stock=None,page=1,page_size=20):
        xs=list(self.products.values());
        if search: xs=[x for x in xs if search.lower() in x.name.lower() or search.lower() in x.sku.lower()]
        if category_id: xs=[x for x in xs if x.category_id==category_id]
        if available is not None: xs=[x for x in xs if (x.stock>0)==available]
        if low_stock: xs=[x for x in xs if x.stock<=x.minimum_stock]
        xs.sort(key=lambda x:x.updated_at,reverse=True); total=len(xs); start=(page-1)*page_size; return xs[start:start+page_size],total
    def get_product(self,pid):
        if pid not in self.products: raise KeyError('Product not found')
        return self.products[pid]
    def movement(self,farmer_id, x:InventoryMovementCreate, actor):
        p=self.get_product(x.product_id); before=p.stock
        after=before+x.quantity if x.movement in (InventoryMovement.STOCK_IN,InventoryMovement.RETURN) else before-x.quantity
        if after<0: raise ValueError('Insufficient stock')
        self.products[p.id]=p.model_copy(update={'stock':after,'updated_at':_now()}); tid=str(uuid4()); tx=InventoryTransactionResponse(id=tid,**x.model_dump(),before_stock=before,after_stock=after,created_at=_now(),created_by=actor); self.inventory_transactions[tid]=tx; return tx
    def cart(self,farmer_id):
        items=[]
        for item in self.carts.get(farmer_id,{}).values():
            p=self.get_product(item['product_id']); q=item['quantity']; items.append(CartItemResponse(id=item['id'],product_id=p.id,product_name=p.name,quantity=q,unit_price=p.price,amount=money(p.price*q)))
        return CartResponse(farmer_id=farmer_id,items=items,subtotal=money(sum((i.amount for i in items),Decimal('0'))),item_count=len(items))
    def add_cart(self,farmer_id,x):
        p=self.get_product(x.product_id)
        if p.stock<x.quantity: raise ValueError('Insufficient stock')
        c=self.carts.setdefault(farmer_id,{}); old=next((v for v in c.values() if v['product_id']==x.product_id),None)
        if old: old['quantity']+=x.quantity
        else: c[str(uuid4())]={'id':str(uuid4()),'product_id':x.product_id,'quantity':x.quantity}
        return self.cart(farmer_id)
    def checkout(self,farmer_id,x):
        c=self.cart(farmer_id)
        if not c.items: raise ValueError('Cart is empty')
        discount=Decimal('0')
        if x.coupon_code:
            cp=next((v for v in self.coupons.values() if v.coupon_number==x.coupon_code),None)
            if not cp or cp.status!=CouponStatus.AVAILABLE or cp.valid_until<date.today(): raise ValueError('Coupon is not valid')
            discount=money(c.subtotal*Decimal('0.10'))
        tax=money((c.subtotal-discount)*Decimal('0.05')); total=money(c.subtotal-discount+tax); pid=str(uuid4()); now=_now(); items=[PurchaseItemResponse(product_id=i.product_id,product_name=i.product_name,quantity=i.quantity,unit_price=i.unit_price,discount=money(i.amount*Decimal('0.10')) if x.coupon_code else Decimal('0'),tax=money(i.amount*Decimal('0.05')),amount=i.amount) for i in c.items]
        for i in c.items: self.movement(farmer_id,InventoryMovementCreate(product_id=i.product_id,quantity=i.quantity,reason=f'Purchase {pid}',movement=InventoryMovement.STOCK_OUT),farmer_id)
        purchase=PurchaseResponse(id=pid,invoice_number=f'INV-{now:%Y%m%d}-{pid[:8].upper()}',status=PurchaseStatus.CONFIRMED,subtotal=c.subtotal,discount=discount,tax=tax,total=total,payment_method=x.payment_method,farmer_id=farmer_id,items=items,created_at=now); self.purchases[pid]=purchase; self.carts[farmer_id]={}; return purchase
    def create_coupon(self,x,actor):
        cid=str(uuid4()); cp=CouponResponse(id=cid,coupon_number=f'KLF-{datetime.utcnow():%Y%m%d}-{cid[:6].upper()}',status=CouponStatus.AVAILABLE,used_count=0,created_at=_now(),**x.model_dump()); self.coupons[cid]=cp; return cp
    def redeem(self,farmer_id,cid):
        cp=self.coupons.get(cid)
        if not cp or (cp.farmer_id and cp.farmer_id!=farmer_id): raise ValueError('Coupon not found')
        if cp.status!=CouponStatus.AVAILABLE or cp.valid_until<date.today() or cp.used_count>=cp.usage_limit: raise ValueError('Coupon cannot be redeemed')
        cp=cp.model_copy(update={'status':CouponStatus.USED,'used_count':cp.used_count+1}); self.coupons[cid]=cp; return cp
store_service=StoreService()
