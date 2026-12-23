'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { toast } from 'sonner'
import { Package, ShoppingCart, Ticket, Trash2 } from 'lucide-react'
import { apiClient } from '@/services/api/client'
import type { FarmerCoupon, FarmerWorkspace } from '@/services/api/farmer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, ErrorNotice, SectionHeading, StatusBadge, formatCurrency, formatDate, getErrorMessage } from '@/components/portal/farmer-workspace-shared'

export type FarmerStoreViewProps = { slug: string; title: string; workspace: FarmerWorkspace; refresh: () => Promise<unknown> }

type CheckoutPreview = { subtotal: string; discount: string; tax: string; total: string; simulated: boolean }

function couponState(coupon: FarmerCoupon) {
  const today = new Date().toISOString().slice(0, 10)
  if (coupon.ends_on < today) return 'expired'
  if (coupon.starts_on > today) return 'upcoming'
  if (coupon.usage_limit !== null && coupon.redeemed_count >= coupon.usage_limit) return 'used'
  return coupon.status
}

function ProductsView({ workspace, refresh }: Omit<FarmerStoreViewProps, 'slug' | 'title'>) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [quantity, setQuantity] = useState<Record<string, number>>({})
  const [cartDraft, setCartDraft] = useState<Record<string, number>>({})
  const [couponCode, setCouponCode] = useState('')
  const [preview, setPreview] = useState<CheckoutPreview | null>(null)
  const [working, setWorking] = useState(false)
  const [actionError, setActionError] = useState('')
  const idempotencyKey = useRef<string | null>(null)
  const categories = [...new Set(workspace.products.map((item) => item.category))].sort()
  const products = useMemo(() => workspace.products.filter((item) => {
    const term = search.trim().toLowerCase()
    return item.status === 'active' && (category === 'all' || item.category === category) && (!term || `${item.name} ${item.sku} ${item.description}`.toLowerCase().includes(term))
  }), [workspace.products, search, category])

  useEffect(() => {
    setCartDraft(Object.fromEntries(workspace.cart.items.map((item) => [item.product_id, item.quantity])))
  }, [workspace.cart.items])

  async function saveCart(items: Array<{ product_id: string; quantity: number }>) {
    setActionError('')
    setWorking(true)
    try {
      await apiClient.put('/farmers/me/cart', { items })
      await refresh()
      toast.success('Cart saved to your farmer account.')
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to update the cart.')
      setActionError(message)
      toast.error(message)
    } finally { setWorking(false) }
  }

  function addProduct(productId: string) {
    const existing = workspace.cart.items.map((item) => ({ product_id: item.product_id, quantity: item.quantity }))
    const selectedQuantity = Math.max(1, Math.min(99, quantity[productId] ?? 1))
    const current = existing.find((item) => item.product_id === productId)
    const next = current
      ? existing.map((item) => item.product_id === productId ? { ...item, quantity: item.quantity + selectedQuantity } : item)
      : [...existing, { product_id: productId, quantity: selectedQuantity }]
    void saveCart(next)
  }

  async function applyCoupon() {
    setActionError('')
    setWorking(true)
    try {
      const result = await apiClient.post<CheckoutPreview>('/farmers/me/orders/preview', { coupon_code: couponCode.trim() || null, idempotency_key: crypto.randomUUID() })
      setPreview(result)
      toast.success(couponCode.trim() ? 'Coupon validated by the backend.' : 'Order total calculated by the backend.')
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to calculate the order total.')
      setActionError(message)
      setPreview(null)
      toast.error(message)
    } finally { setWorking(false) }
  }

  async function placeOrder() {
    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID()
    setActionError('')
    setWorking(true)
    try {
      const result = await apiClient.post<{ order_number: string }>('/farmers/me/orders', { coupon_code: couponCode.trim() || null, idempotency_key: idempotencyKey.current })
      idempotencyKey.current = null
      setPreview(null)
      setCouponCode('')
      await refresh()
      toast.success(`Simulated order ${result.order_number} saved. No payment was taken.`)
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to submit the simulated order.')
      setActionError(message)
      toast.error(message)
    } finally { setWorking(false) }
  }

  const cartItems = workspace.cart.items
  const cartDraftItems = cartItems.map((item) => ({ product_id: item.product_id, quantity: cartDraft[item.product_id] ?? item.quantity })).filter((item) => item.quantity > 0)

  return <div className="flex flex-col gap-5"><SectionHeading title="Product purchase" description="Browse the seeded product catalogue. Cart totals, coupon eligibility, stock checks, and simulated checkout are validated by the backend." />
    {actionError && <ErrorNotice message={actionError} />}
    <Card><CardHeader><CardTitle>Product catalogue</CardTitle><CardDescription>Product names, pricing, and inventory are read from the persisted catalogue.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><FieldGroup className="grid gap-3 sm:grid-cols-2"><Field><FieldLabel htmlFor="product-search">Search products</FieldLabel><Input id="product-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, SKU, or description" /></Field><Field><FieldLabel htmlFor="product-category">Category</FieldLabel><select id="product-category" value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field></FieldGroup>{products.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{products.map((product) => <Card key={product.id} className="flex flex-col"><CardHeader className="pb-3"><div className="mb-3 overflow-hidden rounded-xl bg-muted">{product.image_url?.startsWith('/') ? <Image src={product.image_url} alt={`${product.name} demo product`} width={640} height={480} className="aspect-[4/3] w-full object-cover" /> : <div className="grid aspect-[4/3] place-items-center text-primary"><Package aria-hidden="true" /></div>}</div><CardTitle className="text-base">{product.name}</CardTitle><CardDescription>{product.category} · {product.sku}</CardDescription></CardHeader><CardContent className="mt-auto flex flex-col gap-4"><p className="min-h-10 text-sm text-muted-foreground">{product.description}</p><div className="flex items-end justify-between gap-3"><div><p className="font-semibold">{formatCurrency(product.price)} <span className="text-xs font-normal text-muted-foreground">/ {product.unit}</span></p><p className="text-xs text-muted-foreground">{product.stock} available</p></div><div className="flex items-center gap-2"><Input aria-label={`Quantity for ${product.name}`} type="number" min="1" max={Math.min(99, product.stock)} value={quantity[product.id] ?? 1} onChange={(event) => setQuantity((current) => ({ ...current, [product.id]: Math.max(1, Math.min(99, Number(event.target.value) || 1)) }))} className="w-20" /><Button size="sm" disabled={working || product.stock < 1} onClick={() => addProduct(product.id)}><ShoppingCart data-icon="inline-start" />Add</Button></div></div></CardContent></Card>)}</div> : <EmptyState title="No products match" description="Try a different search or category." icon={Package} />}</CardContent></Card>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
      <Card className="min-w-0"><CardHeader><CardTitle>Shopping cart</CardTitle><CardDescription>{workspace.cart.item_count} item(s) · subtotal {formatCurrency(workspace.cart.subtotal)}</CardDescription></CardHeader><CardContent className="flex flex-col gap-4">{cartItems.length ? <><Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Unit price</TableHead><TableHead>Quantity</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader><TableBody>{cartItems.map((item) => <TableRow key={item.product_id}><TableCell className="font-medium">{item.product_name}<p className="text-xs text-muted-foreground">{item.stock} in stock</p></TableCell><TableCell>{formatCurrency(item.unit_price)}</TableCell><TableCell><Input aria-label={`Cart quantity for ${item.product_name}`} type="number" min="0" max={Math.min(99, item.stock)} value={cartDraft[item.product_id] ?? item.quantity} onChange={(event) => setCartDraft((current) => ({ ...current, [item.product_id]: Math.max(0, Math.min(99, Number(event.target.value) || 0)) }))} className="w-24" /></TableCell><TableCell className="text-right">{formatCurrency(Number(item.unit_price) * (cartDraft[item.product_id] ?? item.quantity))}</TableCell></TableRow>)}</TableBody></Table><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={working} onClick={() => void saveCart(cartDraftItems)}>Update cart</Button><Button variant="ghost" disabled={working} onClick={() => { setCartDraft({}); void saveCart([]) }}><Trash2 data-icon="inline-start" />Clear cart</Button></div></> : <EmptyState title="Your cart is empty" description="Add a catalogue item to start a simulated order." icon={ShoppingCart} />}</CardContent></Card>
      <Card className="min-w-0"><CardHeader><CardTitle>Checkout summary</CardTitle><CardDescription>Discount, tax, and total are calculated on the server from current prices and inventory.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><Field><FieldLabel htmlFor="checkout-coupon">Coupon code</FieldLabel><Input id="checkout-coupon" value={couponCode} onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setPreview(null) }} placeholder="Optional demo code" /></Field><Button variant="outline" disabled={working || !cartItems.length} onClick={() => void applyCoupon()}>{working ? 'Calculating…' : 'Validate coupon and preview'}</Button>{preview && <div className="flex flex-col gap-2 rounded-lg border bg-muted/20 p-4 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(preview.subtotal)}</span></div><div className="flex justify-between"><span>Discount</span><span>− {formatCurrency(preview.discount)}</span></div><div className="flex justify-between"><span>Demo tax</span><span>{formatCurrency(preview.tax)}</span></div><div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{formatCurrency(preview.total)}</span></div><Badge variant="outline" className="self-start">Simulated checkout</Badge></div>}<Button disabled={working || !cartItems.length} onClick={() => void placeOrder()}>{working ? 'Submitting…' : 'Place simulated order'}</Button><p className="text-xs text-muted-foreground">No payment method is charged. Successful orders reserve demo inventory and update coupon usage.</p></CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle>Order history</CardTitle><CardDescription>Orders belong to this demo farmer account. Cancelled demo orders restore stock.</CardDescription></CardHeader><CardContent>{workspace.orders.length ? <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Date</TableHead><TableHead>Items</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader><TableBody>{workspace.orders.map((order) => <TableRow key={order.id}><TableCell className="font-mono text-xs">{order.order_number}</TableCell><TableCell>{formatDate(order.created_at)}</TableCell><TableCell>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</TableCell><TableCell>{formatCurrency(order.total)}</TableCell><TableCell><div className="flex flex-col items-start gap-1"><StatusBadge status={order.status} /><span className="text-[10px] text-muted-foreground">Payment: {order.payment_status} · simulated</span></div></TableCell><TableCell className="text-right">{order.status === 'confirmed' && <Button size="sm" variant="outline" disabled={working} onClick={async () => { setWorking(true); setActionError(''); try { await apiClient.patch(`/farmers/me/orders/${encodeURIComponent(order.id)}/cancel`, {}); await refresh(); toast.success('Demo order cancelled; inventory restored.') } catch (error) { const message = getErrorMessage(error, 'Unable to cancel this order.'); setActionError(message); toast.error(message) } finally { setWorking(false) } }}>Cancel order</Button>}</TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No orders yet" description="Your simulated purchases will appear here." icon={ShoppingCart} />}</CardContent></Card>
  </div>
}

function CouponsView({ workspace }: { workspace: FarmerWorkspace }) {
  const [search, setSearch] = useState('')
  const coupons = workspace.coupons.filter((coupon) => !search || `${coupon.code} ${coupon.description}`.toLowerCase().includes(search.toLowerCase()))
  return <div className="flex flex-col gap-5"><SectionHeading title="Coupons" description="Review synthetic demo offers. Eligibility and redemption are validated by the server during checkout." />
    <Field><FieldLabel htmlFor="coupon-search">Search offers</FieldLabel><Input id="coupon-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Code or campaign description" /></Field>
    {coupons.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{coupons.map((coupon) => <Card key={coupon.id}><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="font-mono text-xl">{coupon.code}</CardTitle><CardDescription className="mt-2">{coupon.description}</CardDescription></div><Ticket className="size-5 text-primary" aria-hidden="true" /></div></CardHeader><CardContent className="flex flex-col gap-3"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Offer</span><span className="font-semibold">{coupon.discount_type === 'percent' ? `${coupon.discount_value}% off` : `${formatCurrency(coupon.discount_value)} off`}</span></div><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Minimum order</span><span>{formatCurrency(coupon.minimum_order)}</span></div><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Valid dates</span><span className="text-xs">{formatDate(coupon.starts_on)} – {formatDate(coupon.ends_on)}</span></div><div className="flex items-center justify-between border-t pt-3"><StatusBadge status={couponState(coupon)} /><Badge variant="outline">Demo campaign</Badge></div></CardContent></Card>)}</div> : <EmptyState title="No coupons found" description="Try another search. Demo campaigns appear here when seeded." icon={Ticket} />}
    <Card><CardContent className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-medium">Ready to use an offer?</p><p className="text-sm text-muted-foreground">Apply the coupon in the simulated product checkout to validate current eligibility.</p></div><Button render={<Link href="/portal/farmer/products" />} nativeButton={false}>Go to product purchase</Button></CardContent></Card>
  </div>
}

export function FarmerStoreViews(props: FarmerStoreViewProps) {
  if (props.slug === 'products') return <ProductsView workspace={props.workspace} refresh={props.refresh} />
  return <CouponsView workspace={props.workspace} />
}
