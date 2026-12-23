import { randomUUID } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { getFarmerCalendar, getFarmerReport, getFarmerWorkspace } from '@/lib/db/farmer-workspace'

export const runtime = 'nodejs'

function backendBaseUrl() {
  const configured = process.env.BACKEND_API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '').replace(/\/api\/v1$/, '') + '/api/v1'
  if (process.env.NODE_ENV !== 'production') return 'http://127.0.0.1:8000/api/v1'
  return null
}

const DEMO_FARMER_USER_ID = '7f6d6be8-a9d2-4ad2-a422-61a19b7a0426'
const notificationPreferenceKeys = new Set(['milk_collection', 'payments', 'veterinary', 'livestock_health', 'orders', 'coupons', 'news', 'schemes'])
const livestockPreferenceKeys = new Set(['vaccination_reminders', 'appointment_reminders', 'pregnancy_reminders', 'calving_reminders', 'insurance_reminders'])
const uiPreferenceValues: Record<string, Set<string>> = {
  theme: new Set(['system', 'light', 'dark']), font_size: new Set(['small', 'normal', 'large']),
  contrast: new Set(['standard', 'high']), language: new Set(['en', 'kn']),
}

type JsonRecord = Record<string, unknown>
function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function roundedAmount(value: number) {
  return (Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2)
}

function preferencePatch(value: unknown, allowed: Set<string>) {
  if (!isRecord(value)) return null
  const entries = Object.entries(value)
  if (!entries.length || entries.some(([key, enabled]) => !allowed.has(key) || typeof enabled !== 'boolean')) return null
  return Object.fromEntries(entries)
}

async function handleFarmerDemoAction(request: NextRequest, route: string) {
  const { method } = request
  const parseBody = async () => {
    try {
      const body: unknown = await request.json()
      return isRecord(body) ? body : null
    } catch {
      return null
    }
  }

  if (method === 'PUT' && route === 'farmers/me/settings') {
    const body = await parseBody()
    if (!body) return NextResponse.json({ detail: 'A valid settings object is required.' }, { status: 400 })
    const notificationPreferences = body.notification_preferences === undefined ? undefined : preferencePatch(body.notification_preferences, notificationPreferenceKeys)
    const livestockPreferences = body.livestock_preferences === undefined ? undefined : preferencePatch(body.livestock_preferences, livestockPreferenceKeys)
    let uiPreferences: JsonRecord | undefined
    if (body.ui_preferences !== undefined) {
      if (!isRecord(body.ui_preferences) || Object.entries(body.ui_preferences).some(([key, value]) => !uiPreferenceValues[key]?.has(String(value)))) {
        return NextResponse.json({ detail: 'One or more UI preferences are invalid.' }, { status: 400 })
      }
      uiPreferences = body.ui_preferences
    }
    if ((body.notification_preferences !== undefined && !notificationPreferences) || (body.livestock_preferences !== undefined && !livestockPreferences)) {
      return NextResponse.json({ detail: 'One or more preference values are invalid.' }, { status: 400 })
    }
    const bankDetails = body.bank_details
    if (bankDetails !== undefined && (!isRecord(bankDetails) || typeof bankDetails.bank_name !== 'string' || bankDetails.bank_name.trim().length < 2 || typeof bankDetails.account_holder !== 'string' || bankDetails.account_holder.trim().length < 2 || typeof bankDetails.account_last4 !== 'string' || !/^\\d{4}$/.test(bankDetails.account_last4) || typeof bankDetails.ifsc !== 'string' || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankDetails.ifsc))) {
      return NextResponse.json({ detail: 'Enter valid demo bank labels and last four digits.' }, { status: 400 })
    }
    if (!notificationPreferences && !livestockPreferences && !uiPreferences && bankDetails === undefined) {
      return NextResponse.json({ detail: 'No supported settings were provided.' }, { status: 400 })
    }
    try {
      const result = await db.execute(sql`UPDATE kl_farmer_settings SET
        notification_preferences = CASE WHEN ${Boolean(notificationPreferences)} THEN (COALESCE(notification_preferences::jsonb, '{}'::jsonb) || ${JSON.stringify(notificationPreferences ?? {})}::jsonb)::json ELSE notification_preferences END,
        livestock_preferences = CASE WHEN ${Boolean(livestockPreferences)} THEN (COALESCE(livestock_preferences::jsonb, '{}'::jsonb) || ${JSON.stringify(livestockPreferences ?? {})}::jsonb)::json ELSE livestock_preferences END,
        ui_preferences = CASE WHEN ${Boolean(uiPreferences)} THEN (COALESCE(ui_preferences::jsonb, '{}'::jsonb) || ${JSON.stringify(uiPreferences ?? {})}::jsonb)::json ELSE ui_preferences END,
        bank_details = CASE WHEN ${bankDetails !== undefined} THEN (COALESCE(bank_details::jsonb, '{}'::jsonb) || ${JSON.stringify(bankDetails ?? {})}::jsonb)::json ELSE bank_details END,
        updated_at = now()
        WHERE user_id = ${DEMO_FARMER_USER_ID} RETURNING user_id`)
      if (!result.rows.length) return NextResponse.json({ detail: 'Farmer demo settings are not seeded.' }, { status: 503 })
      return NextResponse.json({ success: true, demo: true })
    } catch (error) {
      console.error('[v0] Farmer demo settings update failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'Unable to save Farmer demo settings.' }, { status: 503 })
    }
  }

  if (method === 'PUT' && route === 'farmers/me') {
    const body = await parseBody()
    const fullName = typeof body?.full_name === 'string' ? body.full_name.trim() : ''
    const email = body?.email == null ? null : typeof body.email === 'string' ? body.email.trim() : ''
    if (!body || fullName.length < 2 || fullName.length > 160 || (email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))) {
      return NextResponse.json({ detail: 'Enter a valid farmer name and email address.' }, { status: 400 })
    }
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 500) : null
    const village = typeof body.village === 'string' ? body.village.trim().slice(0, 160) : null
    const taluk = typeof body.taluk === 'string' ? body.taluk.trim().slice(0, 160) : null
    const district = typeof body.district === 'string' ? body.district.trim().slice(0, 160) : null
    try {
      const result = await db.execute(sql`UPDATE kl_auth_users SET full_name = ${fullName}, email = ${email}, address = ${address}, village = ${village}, updated_at = now()
        WHERE id = ${DEMO_FARMER_USER_ID} AND identifier = 'KL-FAR-0419' RETURNING id`)
      if (!result.rows.length) return NextResponse.json({ detail: 'Farmer demo profile is not seeded.' }, { status: 503 })
      await db.execute(sql`UPDATE kl_farmer_profiles SET village = ${village}, taluk = ${taluk}, district = ${district}, updated_at = now() WHERE user_id = ${DEMO_FARMER_USER_ID}`)
      await db.execute(sql`UPDATE kl_farmer_settings SET bank_details = jsonb_set(COALESCE(bank_details::jsonb, '{}'::jsonb), '{account_holder}', to_jsonb(${fullName}::text), true)::json, updated_at = now() WHERE user_id = ${DEMO_FARMER_USER_ID}`)
      return NextResponse.json({ success: true, demo: true })
    } catch (error) {
      console.error('[v0] Farmer demo profile update failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'Unable to save Farmer demo profile.' }, { status: 503 })
    }
  }

  if (method === 'POST' && route === 'farmers/me/milk-collections') {
    const body = await parseBody()
    const collectedAtValue = typeof body?.collected_at === 'string' ? body.collected_at : ''
    const collectedAt = new Date(collectedAtValue)
    const quantity = Number(body?.quantity_litres)
    const fat = Number(body?.fat_percent)
    const snf = Number(body?.snf_percent)
    const clr = Number(body?.clr)
    const session = body?.session
    const milkType = body?.milk_type
    const collectionCenterId = typeof body?.collection_center_id === 'string' ? body.collection_center_id : ''
    if (!body || Number.isNaN(collectedAt.getTime()) || !/^\d{4}-\d{2}-\d{2}$/.test(collectedAtValue.slice(0, 10)) || quantity <= 0 || quantity > 10000 || fat < 0 || fat > 100 || snf < 0 || snf > 100 || clr < 0 || clr > 100 || !['morning', 'evening'].includes(String(session)) || !['cow', 'buffalo'].includes(String(milkType)) || !collectionCenterId) {
      return NextResponse.json({ detail: 'Enter valid date, shift, milk type, quantity, and quality values.' }, { status: 400 })
    }
    const collectionDate = collectedAtValue.slice(0, 10)
    const year = Number(collectionDate.slice(0, 4))
    const month = Number(collectionDate.slice(5, 7))
    const rate = year === 2026 && month === 11
      ? 52.2 + (fat - 3.2) * 0.55 + (snf - 8.2) * 0.6
      : 27.5 + Math.max(0, month - 1) * 0.12 + (fat - 3.5) * 0.35 + (snf - 8.2) * 0.15
    const ratePerLitre = (Math.round((rate + Number.EPSILON) * 10000) / 10000).toFixed(4)
    const totalAmount = roundedAmount(quantity * Number(ratePerLitre))
    const existing = await db.execute(sql`SELECT id FROM kl_farmer_collections WHERE farmer_id = ${DEMO_FARMER_USER_ID} AND collection_center_id = ${collectionCenterId} AND collection_date = ${collectionDate} AND session = ${String(session)} LIMIT 1`)
    if (existing.rows.length) return NextResponse.json({ detail: 'A demo collection already exists for this date and shift.' }, { status: 409 })
    const sampleRows = await db.execute(sql`SELECT COALESCE(MAX(sample_number), 0) + 1 AS sample_number FROM kl_farmer_collections WHERE farmer_id = ${DEMO_FARMER_USER_ID}`)
    const sampleNumber = Number(sampleRows.rows[0]?.sample_number ?? 1)
    const id = randomUUID()
    const collectionNumber = `COL-${collectionDate.replaceAll('-', '')}-${String(sampleNumber).padStart(5, '0')}`
    const receiptId = `RCP-${id.slice(0, 12).toUpperCase()}`
    await db.execute(sql`INSERT INTO kl_farmer_collections (id, farmer_id, collection_number, receipt_id, sample_number, collection_center_id, collection_center, collected_at, collection_date, session, milk_type, quantity_litres, fat_percent, snf_percent, clr, rate_per_litre, total_amount, collection_mode, edited, status, quality_status) VALUES (${id}, ${DEMO_FARMER_USER_ID}, ${collectionNumber}, ${receiptId}, ${sampleNumber}, ${collectionCenterId}, 'NARASIPURA MPCS 169 Collection Centre', ${collectedAt.toISOString()}, ${collectionDate}, ${String(session)}, ${String(milkType)}, ${quantity}, ${fat}, ${snf}, ${clr}, ${ratePerLitre}, ${totalAmount}, 'manual', false, 'recorded', 'passed')`)
    await db.execute(sql`INSERT INTO kl_farmer_ledger_entries (id, farmer_id, transaction_type, direction, amount, description, reference_number, occurred_at) VALUES (${randomUUID()}, ${DEMO_FARMER_USER_ID}, 'milk_collection', 'credit', ${totalAmount}, ${`Milk collection credit · ${String(session)} ${collectionDate}`}, ${`COL:${id}`}, ${collectedAt.toISOString()})`)
    return NextResponse.json({ id, collection_number: collectionNumber, receipt_id: receiptId, rate_per_litre: ratePerLitre, total_amount: totalAmount, demo: true }, { status: 201 })
  }

  if (method === 'PUT' && route === 'farmers/me/cart') {
    const body = await parseBody()
    if (!body || !Array.isArray(body.items) || body.items.length > 50) return NextResponse.json({ detail: 'A valid cart item list is required.' }, { status: 400 })
    const items: Array<{ product_id: string; quantity: number }> = []
    const seen = new Set<string>()
    for (const raw of body.items) {
      if (!isRecord(raw) || typeof raw.product_id !== 'string' || !Number.isInteger(raw.quantity) || Number(raw.quantity) < 0 || Number(raw.quantity) > 99 || seen.has(raw.product_id)) return NextResponse.json({ detail: 'Cart items must have unique products and valid quantities.' }, { status: 400 })
      seen.add(raw.product_id)
      if (Number(raw.quantity) > 0) items.push({ product_id: raw.product_id, quantity: Number(raw.quantity) })
    }
    try {
      const checked = [] as Array<{ product_id: string; quantity: number }>
      for (const item of items) {
        const product = await db.execute(sql`SELECT id, stock FROM kl_farmer_products WHERE id = ${item.product_id} AND status = 'active' LIMIT 1`)
        const row = product.rows[0] as { id: string; stock: number } | undefined
        if (!row || item.quantity > Number(row.stock)) return NextResponse.json({ detail: 'A product is unavailable or the requested quantity exceeds demo stock.' }, { status: 400 })
        checked.push(item)
      }
      await db.transaction(async (tx) => {
        await tx.execute(sql`DELETE FROM kl_farmer_cart_items WHERE farmer_id = ${DEMO_FARMER_USER_ID}`)
        for (const item of checked) await tx.execute(sql`INSERT INTO kl_farmer_cart_items (id, farmer_id, product_id, quantity) VALUES (${randomUUID()}, ${DEMO_FARMER_USER_ID}, ${item.product_id}, ${item.quantity})`)
      })
      return NextResponse.json({ success: true, demo: true })
    } catch (error) {
      console.error('[v0] Farmer demo cart update failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'Unable to update the demo cart.' }, { status: 503 })
    }
  }

  if (method === 'POST' && route === 'farmers/me/orders/preview') {
    const body = await parseBody()
    if (!body) return NextResponse.json({ detail: 'A valid checkout request is required.' }, { status: 400 })
    const cart = await db.execute(sql`SELECT c.quantity, p.name, p.price, p.stock FROM kl_farmer_cart_items c JOIN kl_farmer_products p ON p.id = c.product_id WHERE c.farmer_id = ${DEMO_FARMER_USER_ID} AND p.status = 'active'`)
    if (!cart.rows.length) return NextResponse.json({ detail: 'Add an in-stock product to your cart first.' }, { status: 400 })
    const subtotalValue = cart.rows.reduce((sum, row) => sum + Number(row.price) * Number(row.quantity), 0)
    const couponCode = typeof body.coupon_code === 'string' ? body.coupon_code.trim().toUpperCase() : ''
    let discountValue = 0
    if (couponCode) {
      const couponResult = await db.execute(sql`SELECT code, discount_type, discount_value, minimum_order, starts_on, ends_on, usage_limit, redeemed_count, status FROM kl_farmer_coupons WHERE code = ${couponCode} LIMIT 1`)
      const coupon = couponResult.rows[0] as { code: string; discount_type: string; discount_value: number; minimum_order: number; starts_on: string; ends_on: string; usage_limit: number | null; redeemed_count: number; status: string } | undefined
      const today = new Date().toISOString().slice(0, 10)
      if (!coupon || coupon.status !== 'active' || String(coupon.starts_on).slice(0, 10) > today || String(coupon.ends_on).slice(0, 10) < today || (coupon.usage_limit !== null && Number(coupon.redeemed_count) >= Number(coupon.usage_limit)) || subtotalValue < Number(coupon.minimum_order)) {
        return NextResponse.json({ detail: 'This demo coupon is not eligible for the current cart.' }, { status: 400 })
      }
      discountValue = coupon.discount_type === 'percent' ? subtotalValue * Number(coupon.discount_value) / 100 : Number(coupon.discount_value)
    }
    const subtotal = Number(roundedAmount(subtotalValue))
    const discount = Number(roundedAmount(Math.min(subtotalValue, discountValue)))
    const tax = Number(roundedAmount((subtotal - discount) * 0.05))
    return NextResponse.json({ subtotal: roundedAmount(subtotal), discount: roundedAmount(discount), tax: roundedAmount(tax), total: roundedAmount(subtotal - discount + tax), simulated: true, demo: true })
  }

  if (method === 'POST' && route === 'farmers/me/orders') {
    const body = await parseBody()
    const idempotencyKey = typeof body?.idempotency_key === 'string' ? body.idempotency_key.trim() : ''
    if (!body || idempotencyKey.length < 8 || idempotencyKey.length > 100) return NextResponse.json({ detail: 'A valid checkout idempotency key is required.' }, { status: 400 })
    try {
      const order = await db.transaction(async (tx) => {
        const existing = await tx.execute(sql`SELECT order_number FROM kl_farmer_orders WHERE farmer_id = ${DEMO_FARMER_USER_ID} AND idempotency_key = ${idempotencyKey} LIMIT 1`)
        if (existing.rows.length) return { order_number: String(existing.rows[0].order_number) }
        const cart = await tx.execute(sql`SELECT c.product_id, c.quantity, p.name, p.price, p.stock FROM kl_farmer_cart_items c JOIN kl_farmer_products p ON p.id = c.product_id WHERE c.farmer_id = ${DEMO_FARMER_USER_ID} AND p.status = 'active' FOR UPDATE OF p`)
        if (!cart.rows.length) throw new Error('empty-cart')
        for (const row of cart.rows) if (Number(row.quantity) < 1 || Number(row.quantity) > Number(row.stock)) throw new Error('stock-changed')
        const subtotalValue = cart.rows.reduce((sum, row) => sum + Number(row.price) * Number(row.quantity), 0)
        const couponCode = typeof body.coupon_code === 'string' ? body.coupon_code.trim().toUpperCase() : ''
        let discountValue = 0
        if (couponCode) {
          const couponResult = await tx.execute(sql`SELECT code, discount_type, discount_value, minimum_order, starts_on, ends_on, usage_limit, redeemed_count, status FROM kl_farmer_coupons WHERE code = ${couponCode} FOR UPDATE`)
          const coupon = couponResult.rows[0] as { code: string; discount_type: string; discount_value: number; minimum_order: number; starts_on: string; ends_on: string; usage_limit: number | null; redeemed_count: number; status: string } | undefined
          const today = new Date().toISOString().slice(0, 10)
          if (!coupon || coupon.status !== 'active' || String(coupon.starts_on).slice(0, 10) > today || String(coupon.ends_on).slice(0, 10) < today || (coupon.usage_limit !== null && Number(coupon.redeemed_count) >= Number(coupon.usage_limit)) || subtotalValue < Number(coupon.minimum_order)) throw new Error('coupon-ineligible')
          discountValue = coupon.discount_type === 'percent' ? subtotalValue * Number(coupon.discount_value) / 100 : Number(coupon.discount_value)
        }
        const subtotal = Number(roundedAmount(subtotalValue))
        const discount = Number(roundedAmount(Math.min(subtotalValue, discountValue)))
        const tax = Number(roundedAmount((subtotal - discount) * 0.05))
        const total = Number(roundedAmount(subtotal - discount + tax))
        const id = randomUUID()
        const orderNumber = `ORD-DEMO-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${id.slice(0, 6).toUpperCase()}`
        await tx.execute(sql`INSERT INTO kl_farmer_orders (id, farmer_id, order_number, idempotency_key, coupon_code, subtotal, discount, tax, total, status, payment_status, simulated) VALUES (${id}, ${DEMO_FARMER_USER_ID}, ${orderNumber}, ${idempotencyKey}, ${couponCode || null}, ${roundedAmount(subtotal)}, ${roundedAmount(discount)}, ${roundedAmount(tax)}, ${roundedAmount(total)}, 'confirmed', 'simulated', true)`)
        for (const row of cart.rows) {
          const quantity = Number(row.quantity)
          const price = Number(row.price)
          const inventoryUpdate = await tx.execute(sql`UPDATE kl_farmer_products SET stock = stock - ${quantity}, updated_at = now() WHERE id = ${String(row.product_id)} AND stock >= ${quantity} RETURNING id`)
          if (!inventoryUpdate.rows.length) throw new Error('stock-changed')
          await tx.execute(sql`INSERT INTO kl_farmer_order_items (id, order_id, product_id, product_name, quantity, unit_price, amount) VALUES (${randomUUID()}, ${id}, ${String(row.product_id)}, ${String(row.name)}, ${quantity}, ${roundedAmount(price)}, ${roundedAmount(price * quantity)})`)
        }
        if (couponCode) await tx.execute(sql`UPDATE kl_farmer_coupons SET redeemed_count = redeemed_count + 1 WHERE code = ${couponCode}`)
        await tx.execute(sql`DELETE FROM kl_farmer_cart_items WHERE farmer_id = ${DEMO_FARMER_USER_ID}`)
        return { order_number: orderNumber }
      })
      return NextResponse.json({ ...order, demo: true, simulated: true }, { status: 201 })
    } catch (error) {
      console.error('[v0] Farmer simulated order failed', error instanceof Error ? error.message : 'unknown error')
      const reason = error instanceof Error ? error.message : ''
      const detail = reason === 'empty-cart' ? 'Add an in-stock product to your cart first.' : reason === 'coupon-ineligible' ? 'This demo coupon is not eligible for the current cart.' : reason === 'stock-changed' ? 'Demo stock changed. Review the cart and try again.' : 'Unable to place the simulated order.'
      return NextResponse.json({ detail }, { status: reason ? 400 : 503 })
    }
  }

  const cancelOrderMatch = route.match(/^farmers\/me\/orders\/([^/]+)\/cancel$/)
  if (method === 'PATCH' && cancelOrderMatch) {
    try {
      await db.transaction(async (tx) => {
        const orderId = decodeURIComponent(cancelOrderMatch[1])
        const orderResult = await tx.execute(sql`SELECT id, coupon_code FROM kl_farmer_orders WHERE id = ${orderId} AND farmer_id = ${DEMO_FARMER_USER_ID} AND status = 'confirmed' AND simulated = true FOR UPDATE`)
        const order = orderResult.rows[0] as { id: string; coupon_code: string | null } | undefined
        if (!order) throw new Error('order-not-cancellable')
        const items = await tx.execute(sql`SELECT product_id, quantity FROM kl_farmer_order_items WHERE order_id = ${order.id}`)
        for (const item of items.rows) await tx.execute(sql`UPDATE kl_farmer_products SET stock = stock + ${Number(item.quantity)}, updated_at = now() WHERE id = ${String(item.product_id)}`)
        await tx.execute(sql`UPDATE kl_farmer_orders SET status = 'cancelled' WHERE id = ${order.id} AND farmer_id = ${DEMO_FARMER_USER_ID}`)
        if (order.coupon_code) await tx.execute(sql`UPDATE kl_farmer_coupons SET redeemed_count = GREATEST(0, redeemed_count - 1) WHERE code = ${order.coupon_code}`)
      })
      return NextResponse.json({ success: true, demo: true, payment_status: 'simulated' })
    } catch (error) {
      console.error('[v0] Farmer simulated order cancellation failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'This simulated order cannot be cancelled.' }, { status: 409 })
    }
  }

  const demoPaymentMatch = route.match(/^payments\/([^/]+)\/demo-complete$/)
  if (method === 'PATCH' && demoPaymentMatch) {
    try {
      const paymentId = decodeURIComponent(demoPaymentMatch[1])
      await db.transaction(async (tx) => {
        const result = await tx.execute(sql`SELECT id, payment_reference, net_payable, status, simulated FROM kl_farmer_payments WHERE id = ${paymentId} AND farmer_id = ${DEMO_FARMER_USER_ID} FOR UPDATE`)
        const payment = result.rows[0] as { id: string; payment_reference: string; net_payable: string; status: string; simulated: boolean } | undefined
        if (!payment || !payment.simulated) throw new Error('payment-not-found')
        if (payment.status === 'completed') return
        await tx.execute(sql`UPDATE kl_farmer_payments SET status = 'completed', settlement_date = now() WHERE id = ${payment.id} AND farmer_id = ${DEMO_FARMER_USER_ID}`)
        await tx.execute(sql`INSERT INTO kl_farmer_ledger_entries (id, farmer_id, transaction_type, direction, amount, description, reference_number, occurred_at) VALUES (${randomUUID()}, ${DEMO_FARMER_USER_ID}, 'payment', 'debit', ${payment.net_payable}, 'Simulated milk payment settlement', ${`PAY:${payment.id}`}, now()) ON CONFLICT (reference_number) DO NOTHING`)
      })
      return NextResponse.json({ success: true, demo: true, simulated: true })
    } catch (error) {
      console.error('[v0] Farmer simulated payment update failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'Unable to update this simulated payment.' }, { status: 404 })
    }
  }

  if (method === 'PATCH' && route === 'notifications/read-all') {
    await db.execute(sql`UPDATE kl_farmer_notifications SET is_read = true WHERE farmer_id = ${DEMO_FARMER_USER_ID}`)
    return NextResponse.json({ success: true, demo: true })
  }

  const notificationMatch = route.match(/^notifications\/([^/]+)\/read$/)
  if (method === 'PATCH' && notificationMatch) {
    const result = await db.execute(sql`UPDATE kl_farmer_notifications SET is_read = true WHERE id = ${decodeURIComponent(notificationMatch[1])} AND farmer_id = ${DEMO_FARMER_USER_ID} RETURNING id`)
    return result.rows.length ? NextResponse.json({ success: true, demo: true }) : NextResponse.json({ detail: 'Notification not found.' }, { status: 404 })
  }

  if (method === 'POST' && route === 'farmers/me/support-tickets') {
    const body = await parseBody()
    const allowedCategories = new Set(['account', 'collections', 'payments', 'appointments', 'orders', 'other'])
    const category = typeof body?.category === 'string' ? body.category : ''
    const subject = typeof body?.subject === 'string' ? body.subject.trim() : ''
    const description = typeof body?.description === 'string' ? body.description.trim() : ''
    if (!body || !allowedCategories.has(category) || subject.length < 3 || subject.length > 160 || description.length < 10 || description.length > 3000) {
      return NextResponse.json({ detail: 'Enter a valid support category, subject, and description.' }, { status: 400 })
    }
    const id = randomUUID()
    const reference = `DEMO-SUP-${Date.now().toString(36).toUpperCase()}-${id.slice(0, 6).toUpperCase()}`
    await db.execute(sql`INSERT INTO kl_farmer_support_tickets (id, farmer_id, reference, category, subject, description, status) VALUES (${id}, ${DEMO_FARMER_USER_ID}, ${reference}, ${category}, ${subject}, ${description}, 'open')`)
    return NextResponse.json({ id, reference, demo: true }, { status: 201 })
  }

  if (method === 'POST' && route === 'farmers/me/feature-feedback') {
    const body = await parseBody()
    const feature = typeof body?.feature_name === 'string' ? body.feature_name.trim() : ''
    const message = typeof body?.message === 'string' ? body.message.trim() : ''
    if (!body || feature.length < 2 || feature.length > 100 || message.length < 5 || message.length > 1000) {
      return NextResponse.json({ detail: 'Enter a feature and feedback message.' }, { status: 400 })
    }
    const id = randomUUID()
    await db.execute(sql`INSERT INTO kl_farmer_feedback (id, farmer_id, feature_name, message, status) VALUES (${id}, ${DEMO_FARMER_USER_ID}, ${feature}, ${message}, 'received')`)
    return NextResponse.json({ id, status: 'received', demo: true }, { status: 201 })
  }

  const datePattern = /^\d{4}-\d{2}-\d{2}$/
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
  const todayIso = new Date().toISOString().slice(0, 10)

  if (method === 'POST' && route === 'farmers/me/appointments') {
    const body = await parseBody()
    const livestockId = typeof body?.livestock_id === 'string' ? body.livestock_id : ''
    const appointmentType = typeof body?.appointment_type === 'string' ? body.appointment_type : ''
    const appointmentDate = typeof body?.appointment_date === 'string' ? body.appointment_date : ''
    const startTime = typeof body?.start_time === 'string' ? body.start_time.slice(0, 5) : ''
    const description = typeof body?.issue_description === 'string' ? body.issue_description.trim() : ''
    if (!body || !livestockId || !appointmentType || appointmentType.length > 60 || !/^[a-z_]+$/.test(appointmentType) || !datePattern.test(appointmentDate) || appointmentDate < todayIso || !timePattern.test(startTime) || description.length < 5 || description.length > 2000) {
      return NextResponse.json({ detail: 'Choose an animal, appointment type, a future date and time, and describe the issue (at least 5 characters).' }, { status: 400 })
    }
    const animal = await db.execute(sql`SELECT id, tag_number, name FROM kl_farmer_livestock WHERE id = ${livestockId} AND farmer_id = ${DEMO_FARMER_USER_ID} LIMIT 1`)
    const row = animal.rows[0] as JsonRecord | undefined
    if (!row) return NextResponse.json({ detail: 'The selected animal was not found in your livestock records.' }, { status: 404 })
    const id = randomUUID()
    await db.execute(sql`INSERT INTO kl_farmer_appointments (id, farmer_id, livestock_id, livestock_tag, livestock_name, appointment_type, appointment_date, start_time, issue_description, status)
      VALUES (${id}, ${DEMO_FARMER_USER_ID}, ${livestockId}, ${String(row.tag_number)}, ${String(row.name)}, ${appointmentType}, ${appointmentDate}::date, ${startTime}::time, ${description}, 'requested')`)
    return NextResponse.json({ id, status: 'requested', demo: true }, { status: 201 })
  }

  const appointmentAction = route.match(/^farmers\/me\/appointments\/([^/]+)\/(cancel|reschedule)$/)
  if (method === 'PATCH' && appointmentAction) {
    const appointmentId = decodeURIComponent(appointmentAction[1])
    const action = appointmentAction[2]
    const existing = await db.execute(sql`SELECT status FROM kl_farmer_appointments WHERE id = ${appointmentId} AND farmer_id = ${DEMO_FARMER_USER_ID} LIMIT 1`)
    const current = existing.rows[0] as JsonRecord | undefined
    if (!current) return NextResponse.json({ detail: 'Appointment request not found.' }, { status: 404 })
    if (['cancelled', 'completed'].includes(String(current.status))) {
      return NextResponse.json({ detail: `This appointment is already ${String(current.status)} and cannot be changed.` }, { status: 409 })
    }
    if (action === 'cancel') {
      await db.execute(sql`UPDATE kl_farmer_appointments SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ${appointmentId} AND farmer_id = ${DEMO_FARMER_USER_ID}`)
      return NextResponse.json({ id: appointmentId, status: 'cancelled' })
    }
    const body = await parseBody()
    const appointmentDate = typeof body?.appointment_date === 'string' ? body.appointment_date : ''
    const startTime = typeof body?.start_time === 'string' ? body.start_time.slice(0, 5) : ''
    if (!datePattern.test(appointmentDate) || appointmentDate < todayIso || !timePattern.test(startTime)) {
      return NextResponse.json({ detail: 'Choose a valid future date and time to reschedule.' }, { status: 400 })
    }
    await db.execute(sql`UPDATE kl_farmer_appointments SET appointment_date = ${appointmentDate}::date, start_time = ${startTime}::time, status = 'requested', updated_at = CURRENT_TIMESTAMP WHERE id = ${appointmentId} AND farmer_id = ${DEMO_FARMER_USER_ID}`)
    return NextResponse.json({ id: appointmentId, status: 'requested' })
  }

  if (method === 'GET' && route === 'farmers/me/reports') {
    const params = request.nextUrl.searchParams
    return NextResponse.json(await getFarmerReport({ dateFrom: params.get('date_from'), dateTo: params.get('date_to'), milkType: params.get('milk_type'), shift: params.get('shift') }), { headers: { 'Cache-Control': 'no-store' } })
  }

  return null
}

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  const route = path.join('/')
  if (request.method === 'GET' && route === 'farmers/me/workspace') {
    try {
      return NextResponse.json(await getFarmerWorkspace(), { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      console.error('[v0] Neon Farmer workspace read failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'Unable to load the seeded Farmer demo data from Neon.' }, { status: 503 })
    }
  }
  if (request.method === 'GET' && route === 'farmers/me/milk-collections/calendar') {
    try {
      const month = request.nextUrl.searchParams.get('month') ?? ''
      const selectedDate = request.nextUrl.searchParams.get('selected_date')
      const shift = request.nextUrl.searchParams.get('shift')
      return NextResponse.json(await getFarmerCalendar(month, selectedDate, shift), { headers: { 'Cache-Control': 'no-store' } })
    } catch (error) {
      console.error('[v0] Neon Farmer calendar read failed', error instanceof Error ? error.message : 'unknown error')
      return NextResponse.json({ detail: 'Unable to load the Farmer collection calendar from Neon.' }, { status: 503 })
    }
  }

  const localAction = await handleFarmerDemoAction(request, route)
  if (localAction) return localAction

  const baseUrl = backendBaseUrl()
  if (!baseUrl) {
    return NextResponse.json({ detail: 'Backend API URL is not configured' }, { status: 503 })
  }

  const target = `${baseUrl}/${path.join('/')}${request.nextUrl.search}`
  const headers = new Headers()
  for (const name of ['authorization', 'content-type', 'cookie', 'accept']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  let response: Response
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer(),
      redirect: 'manual',
      cache: 'no-store',
    })
  } catch (error) {
    console.error('[v0] Backend API proxy failed', { target, error: error instanceof Error ? error.message : 'unknown error' })
    return NextResponse.json({ detail: 'Backend API unavailable' }, { status: 502 })
  }
  const responseHeaders = new Headers()
  const contentType = response.headers.get('content-type')
  if (contentType) responseHeaders.set('content-type', contentType)
  const setCookie = response.headers.get('set-cookie')
  if (setCookie) responseHeaders.set('set-cookie', setCookie)
  return new NextResponse(response.body, { status: response.status, headers: responseHeaders })
}

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const PATCH = proxy
export const DELETE = proxy
