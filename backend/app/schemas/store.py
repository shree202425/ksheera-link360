from datetime import date, datetime
from decimal import Decimal
from enum import StrEnum
from pydantic import BaseModel, ConfigDict, Field

class ProductStatus(StrEnum): ACTIVE='active'; INACTIVE='inactive'; ARCHIVED='archived'
class PurchaseStatus(StrEnum): PENDING='pending'; CONFIRMED='confirmed'; PROCESSING='processing'; READY='ready'; COMPLETED='completed'; CANCELLED='cancelled'; REFUNDED='refunded'
class PaymentMethod(StrEnum): CASH='cash'; UPI='upi'; BANK='bank'; DEBIT_CARD='debit_card'; CREDIT_CARD='credit_card'; MILK_PAYMENT='milk_payment'
class CouponStatus(StrEnum): AVAILABLE='available'; USED='used'; EXPIRED='expired'; CANCELLED='cancelled'; LOCKED='locked'
class InventoryMovement(StrEnum): STOCK_IN='stock_in'; STOCK_OUT='stock_out'; ADJUSTMENT='adjustment'; RETURN='return'; DAMAGED='damaged'

class Page(BaseModel): page:int=Field(1,ge=1); page_size:int=Field(20,ge=1,le=100)
class CategoryBase(BaseModel): name:str=Field(min_length=2,max_length=120); description:str|None=None
class CategoryCreate(CategoryBase): pass
class CategoryResponse(CategoryBase): model_config=ConfigDict(from_attributes=True); id:str; status:ProductStatus='active'; created_at:datetime
class ProductCreate(BaseModel): name:str=Field(min_length=2,max_length=160); category_id:str; description:str|None=None; image_url:str|None=None; price:Decimal=Field(gt=0,max_digits=14,decimal_places=2); unit:str=Field(min_length=1,max_length=40); stock:Decimal=Field(default=Decimal('0'),ge=0,max_digits=14,decimal_places=3); minimum_stock:Decimal=Field(default=Decimal('0'),ge=0,max_digits=14,decimal_places=3); sku:str=Field(min_length=2,max_length=64); barcode:str|None=None
class ProductResponse(ProductCreate): model_config=ConfigDict(from_attributes=True); id:str; status:ProductStatus='active'; created_at:datetime; updated_at:datetime
class ProductStatusUpdate(BaseModel): status:ProductStatus
class SupplierCreate(BaseModel): name:str=Field(min_length=2,max_length=160); contact:str|None=None; address:str|None=None; gst_number:str|None=None; product_ids:list[str]=[]
class SupplierResponse(SupplierCreate): id:str; status:ProductStatus='active'; created_at:datetime
class InventoryMovementCreate(BaseModel): product_id:str; quantity:Decimal=Field(gt=0,max_digits=14,decimal_places=3); reason:str=Field(min_length=2,max_length=240); reference:str|None=None; movement:InventoryMovement
class InventoryTransactionResponse(InventoryMovementCreate): id:str; before_stock:Decimal; after_stock:Decimal; created_at:datetime; created_by:str
class CartItemCreate(BaseModel): product_id:str; quantity:Decimal=Field(gt=0,max_digits=12,decimal_places=3)
class CartItemUpdate(BaseModel): quantity:Decimal=Field(gt=0,max_digits=12,decimal_places=3)
class CartItemResponse(BaseModel): id:str; product_id:str; product_name:str; quantity:Decimal; unit_price:Decimal; amount:Decimal
class CartResponse(BaseModel): farmer_id:str; items:list[CartItemResponse]; subtotal:Decimal; item_count:int
class CheckoutPreviewRequest(BaseModel): coupon_code:str|None=None
class CheckoutResponse(BaseModel): id:str; invoice_number:str; status:PurchaseStatus; subtotal:Decimal; discount:Decimal; tax:Decimal; total:Decimal; payment_method:PaymentMethod
class PurchaseItemResponse(BaseModel): product_id:str; product_name:str; quantity:Decimal; unit_price:Decimal; discount:Decimal; tax:Decimal; amount:Decimal
class PurchaseResponse(CheckoutResponse): farmer_id:str; items:list[PurchaseItemResponse]; created_at:datetime
class PurchaseCreate(BaseModel): payment_method:PaymentMethod; coupon_code:str|None=None
class ReturnCreate(BaseModel): items:dict[str,Decimal]; reason:str=Field(min_length=3,max_length=500)
class ReturnResponse(BaseModel): id:str; purchase_id:str; status:str; reason:str; items:dict[str,Decimal]; created_at:datetime
class CouponCreate(BaseModel): service_name:str=Field(min_length=2,max_length=160); description:str|None=None; valid_from:date; valid_until:date; usage_limit:int=Field(1,ge=1); farmer_id:str|None=None
class CouponResponse(CouponCreate): id:str; coupon_number:str; status:CouponStatus; used_count:int=0; created_at:datetime
class AnalyticsResponse(BaseModel): total_sales:Decimal; today_sales:Decimal; monthly_sales:Decimal; top_products:list[dict]; low_stock_products:list[dict]; category_performance:list[dict]; payment_methods:list[dict]; milk_payment_deductions:Decimal; purchase_trends:list[dict]
