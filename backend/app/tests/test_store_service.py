from decimal import Decimal

from app.schemas.store import CartItemCreate, PaymentMethod, PurchaseCreate
from app.services.store_service import StoreService


def test_cart_and_checkout_reduce_inventory():
    service = StoreService()
    farmer_id = "farmer-test"
    product = next(iter(service.products.values()))
    before = product.stock

    cart = service.add_cart(farmer_id, CartItemCreate(product_id=product.id, quantity=Decimal("2")))
    assert cart.item_count == 1
    assert cart.subtotal == product.price * 2

    purchase = service.checkout(farmer_id, PurchaseCreate(payment_method=PaymentMethod.UPI))
    assert purchase.total > 0
    assert service.products[product.id].stock == before - Decimal("2")
    assert service.cart(farmer_id).item_count == 0


def test_stock_out_cannot_exceed_inventory():
    service = StoreService()
    product = next(iter(service.products.values()))
    from app.schemas.store import InventoryMovement, InventoryMovementCreate

    try:
        service.movement(
            "staff-test",
            InventoryMovementCreate(
                product_id=product.id,
                quantity=product.stock + 1,
                reason="invalid stock out",
                movement=InventoryMovement.STOCK_OUT,
            ),
            "staff-test",
        )
    except ValueError as exc:
        assert "Insufficient stock" in str(exc)
    else:
        raise AssertionError("Expected stock validation failure")


def test_product_search_and_low_stock_filter():
    service = StoreService()
    product = next(iter(service.products.values()))
    service.products[product.id] = product.model_copy(update={"stock": Decimal("1")})

    items, total = service.list_products(search=product.name, low_stock=True)
    assert total == 1
    assert items[0].id == product.id
