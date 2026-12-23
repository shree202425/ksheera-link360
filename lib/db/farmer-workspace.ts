import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from './index'
import type { FarmerAppointment, FarmerCollection, FarmerCoupon, FarmerLedgerEntry, FarmerLivestock, FarmerNewsItem, FarmerNotification, FarmerOrder, FarmerPayment, FarmerProduct, FarmerScheme, FarmerSettings, FarmerSupportTicket, FarmerWorkspace } from '@/services/api/farmer'

const FARMER_USER_ID = '7f6d6be8-a9d2-4ad2-a422-61a19b7a0426'
const FARMER_IDENTIFIER = 'KL-FAR-0419'
const DEFAULT_NOTIFICATION_PREFERENCES = { milk_collection: true, payments: true, veterinary: true, livestock_health: true, orders: true, coupons: true, news: true, schemes: true }
const DEFAULT_UI_PREFERENCES = { theme: 'system' as const, font_size: 'normal' as const, contrast: 'standard' as const, language: 'en' as const }
const DEFAULT_LIVESTOCK_PREFERENCES = { vaccination_reminders: true, appointment_reminders: true, pregnancy_reminders: true, calving_reminders: true, insurance_reminders: true }

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString()
  return value == null ? '' : String(value)
}

function day(value: unknown): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? '')
}

function amount(value: unknown): string {
  return value == null ? '0' : String(value)
}

function collection(row: Record<string, unknown>): FarmerCollection {
  return {
    id: String(row.id), farmer_id: String(row.farmer_id), collection_number: String(row.collection_number), receipt_id: String(row.receipt_id),
    sample_number: Number(row.sample_number), collection_center_id: String(row.collection_center_id), collection_center: String(row.collection_center),
    collected_at: iso(row.collected_at), collection_date: day(row.collection_date), session: row.session as FarmerCollection['session'],
    milk_type: row.milk_type as FarmerCollection['milk_type'], quantity_litres: amount(row.quantity_litres), fat_percent: amount(row.fat_percent),
    snf_percent: amount(row.snf_percent), clr: amount(row.clr), rate_per_litre: amount(row.rate_per_litre), total_amount: amount(row.total_amount),
    collection_mode: String(row.collection_mode), edited: Boolean(row.edited), status: String(row.status),
  }
}

function payment(row: Record<string, unknown>): FarmerPayment {
  return {
    id: String(row.id), farmer_id: String(row.farmer_id), payment_reference: String(row.payment_reference), period_start: day(row.period_start),
    period_end: day(row.period_end), gross_earnings: amount(row.gross_earnings), total_deductions: amount(row.total_deductions),
    net_payable: amount(row.net_payable), status: row.status as FarmerPayment['status'], payment_method: String(row.payment_method),
    simulated: Boolean(row.simulated), settlement_date: row.settlement_date ? iso(row.settlement_date) : null,
    created_at: row.created_at ? iso(row.created_at) : null,
  }
}

function toPassbook(rows: Record<string, unknown>[]) {
  let balance = 0
  const entries: FarmerLedgerEntry[] = rows.map((row) => {
    const value = Number(row.amount ?? 0)
    balance += row.direction === 'credit' ? value : -value
    return {
      id: String(row.id), date: iso(row.occurred_at), type: String(row.transaction_type), direction: row.direction as FarmerLedgerEntry['direction'],
      description: String(row.description), reference_number: String(row.reference_number), amount: amount(row.amount), balance_after: balance.toFixed(2),
    }
  })
  return { opening_balance: '0.00', closing_balance: balance.toFixed(2), entries }
}

export async function getFarmerWorkspace(): Promise<FarmerWorkspace> {
  const [users, profiles, collectionRows, paymentRows, ledgerRows, productRows, couponRows, cartRows, orderRows, orderItemRows, livestockRows, appointmentRows, notificationRows, settingsRows, newsRows, schemeRows, ticketRows, chatRows] = await Promise.all([
    db.execute(sql`SELECT id, identifier, full_name, mobile_number, email, village, address, preferred_language, status FROM kl_auth_users WHERE id = ${FARMER_USER_ID} AND identifier = ${FARMER_IDENTIFIER} LIMIT 1`),
    db.execute(sql`SELECT farmer_id, village, taluk, district, society_id, society_name, collection_center_id, collection_center FROM kl_farmer_profiles WHERE user_id = ${FARMER_USER_ID} LIMIT 1`),
    db.execute(sql`SELECT id, farmer_id, collection_number, receipt_id, sample_number, collection_center_id, collection_center, collected_at, collection_date, session, milk_type, quantity_litres, fat_percent, snf_percent, clr, rate_per_litre, total_amount, collection_mode, edited, status FROM kl_farmer_collections WHERE farmer_id = ${FARMER_USER_ID} ORDER BY collected_at DESC`),
    db.execute(sql`SELECT id, farmer_id, payment_reference, period_start, period_end, gross_earnings, total_deductions, net_payable, status, payment_method, simulated, settlement_date, created_at FROM kl_farmer_payments WHERE farmer_id = ${FARMER_USER_ID} ORDER BY period_start DESC`),
    db.execute(sql`SELECT id, transaction_type, direction, amount, description, reference_number, occurred_at FROM kl_farmer_ledger_entries WHERE farmer_id = ${FARMER_USER_ID} ORDER BY occurred_at, id`),
    db.execute(sql`SELECT id, sku, name, category, description, image_url, price, stock, unit, status FROM kl_farmer_products WHERE status = 'active' ORDER BY name`),
    db.execute(sql`SELECT id, code, description, discount_type, discount_value, minimum_order, starts_on, ends_on, usage_limit, redeemed_count, status FROM kl_farmer_coupons ORDER BY starts_on DESC`),
    db.execute(sql`SELECT c.id, c.product_id, c.quantity, p.name AS product_name, p.price AS unit_price, p.stock FROM kl_farmer_cart_items c JOIN kl_farmer_products p ON p.id = c.product_id WHERE c.farmer_id = ${FARMER_USER_ID} ORDER BY c.updated_at DESC`),
    db.execute(sql`SELECT id, order_number, coupon_code, subtotal, discount, tax, total, status, payment_status, simulated, created_at FROM kl_farmer_orders WHERE farmer_id = ${FARMER_USER_ID} ORDER BY created_at DESC`),
    db.execute(sql`SELECT i.order_id, i.product_id, i.product_name, i.quantity, i.unit_price, i.amount FROM kl_farmer_order_items i JOIN kl_farmer_orders o ON o.id = i.order_id WHERE o.farmer_id = ${FARMER_USER_ID} ORDER BY i.order_id`),
    db.execute(sql`SELECT id, tag_number, name, species, breed, age_years, status FROM kl_farmer_livestock WHERE farmer_id = ${FARMER_USER_ID} ORDER BY tag_number`),
    db.execute(sql`SELECT id, livestock_id, livestock_tag, livestock_name, appointment_type, appointment_date, start_time, issue_description, doctor_name, status, created_at, updated_at FROM kl_farmer_appointments WHERE farmer_id = ${FARMER_USER_ID} ORDER BY appointment_date, start_time`),
    db.execute(sql`SELECT id, category, title, message, related_type, related_id, is_read, created_at FROM kl_farmer_notifications WHERE farmer_id = ${FARMER_USER_ID} ORDER BY created_at DESC`),
    db.execute(sql`SELECT notification_preferences, ui_preferences, livestock_preferences, bank_details FROM kl_farmer_settings WHERE user_id = ${FARMER_USER_ID} LIMIT 1`),
    db.execute(sql`SELECT id, title, description, category, published_at, issuing_organization, source_label, is_demo FROM kl_farmer_news WHERE status = 'published' ORDER BY published_at DESC`),
    db.execute(sql`SELECT id, name, description, category, eligibility, benefits, required_documents, application_procedure, source_label, official_url, deadline, is_verified FROM kl_farmer_schemes WHERE status = 'published' ORDER BY name`),
    db.execute(sql`SELECT id, reference, category, subject, description, status, created_at FROM kl_farmer_support_tickets WHERE farmer_id = ${FARMER_USER_ID} ORDER BY created_at DESC`),
    db.execute(sql`SELECT id, conversation_id, role, message, created_at FROM kl_farmer_chat_messages WHERE farmer_id = ${FARMER_USER_ID} ORDER BY created_at`),
  ])

  const user = users.rows[0] as Record<string, unknown> | undefined
  if (!user) throw new Error('The seeded Farmer demo account was not found in Neon.')
  const profileRow = profiles.rows[0] as Record<string, unknown> | undefined
  const profile = {
    id: FARMER_USER_ID, farmer_id: String(user.identifier), full_name: String(user.full_name ?? 'Farmer'), mobile_number: String(user.mobile_number ?? ''),
    email: user.email ? String(user.email) : null, village: String(profileRow?.village ?? user.village ?? ''), taluk: profileRow?.taluk ? String(profileRow.taluk) : null,
    district: profileRow?.district ? String(profileRow.district) : null, society_id: profileRow?.society_id ? String(profileRow.society_id) : null,
    society: String(profileRow?.society_name ?? 'Demo dairy society'), collection_center_id: String(profileRow?.collection_center_id ?? 'DEMO-CENTER-169'),
    collection_center: String(profileRow?.collection_center ?? 'Demo collection center'), address: user.address ? String(user.address) : null,
    preferred_language: String(user.preferred_language ?? 'en'), status: String(user.status ?? 'active'), demo_account: true,
  }
  const collections = (collectionRows.rows as Record<string, unknown>[]).map(collection)
  const payments = (paymentRows.rows as Record<string, unknown>[]).map(payment)
  const ledger = toPassbook(ledgerRows.rows as Record<string, unknown>[])
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const monthPrefix = today.slice(0, 7)
  const todayRows = collections.filter((row) => row.collection_date === today)
  const monthRows = collections.filter((row) => row.collection_date.startsWith(monthPrefix))
  const sum = (rows: FarmerCollection[], key: 'quantity_litres' | 'total_amount') => rows.reduce((total, row) => total + Number(row[key]), 0)
  const average = (rows: FarmerCollection[], key: 'fat_percent' | 'snf_percent') => rows.length ? rows.reduce((total, row) => total + Number(row[key]), 0) / rows.length : 0
  const activeCoupons = (couponRows.rows as Record<string, unknown>[]).filter((row) => row.status === 'active' && day(row.starts_on) <= today && day(row.ends_on) >= today && (row.usage_limit == null || Number(row.redeemed_count) < Number(row.usage_limit)))
  const notifications: FarmerNotification[] = (notificationRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), category: String(row.category), title: String(row.title), message: String(row.message),
    related_type: row.related_type ? String(row.related_type) : null, related_id: row.related_id ? String(row.related_id) : null,
    is_read: Boolean(row.is_read), created_at: iso(row.created_at), channel: 'in_app', delivery_claim: 'In-app only; no external message was sent.',
  }))
  const coupons: FarmerCoupon[] = (couponRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), code: String(row.code), description: String(row.description), discount_type: row.discount_type as FarmerCoupon['discount_type'],
    discount_value: amount(row.discount_value), minimum_order: amount(row.minimum_order), starts_on: day(row.starts_on), ends_on: day(row.ends_on),
    usage_limit: row.usage_limit == null ? null : Number(row.usage_limit), redeemed_count: Number(row.redeemed_count),
    status: day(row.ends_on) < today ? 'expired' : String(row.status), demo_content: true,
  }))
  const products: FarmerProduct[] = (productRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), sku: String(row.sku), name: String(row.name), category: String(row.category), description: String(row.description),
    image_url: row.image_url ? String(row.image_url) : null, price: amount(row.price), stock: Number(row.stock), unit: String(row.unit), status: String(row.status),
  }))
  const cartItems = (cartRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), product_id: String(row.product_id), product_name: String(row.product_name), quantity: Number(row.quantity),
    unit_price: amount(row.unit_price), amount: (Number(row.unit_price) * Number(row.quantity)).toFixed(2), stock: Number(row.stock),
  }))
  const orderItems = orderItemRows.rows as Record<string, unknown>[]
  const orders: FarmerOrder[] = (orderRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), order_number: String(row.order_number), coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    subtotal: amount(row.subtotal), discount: amount(row.discount), tax: amount(row.tax), total: amount(row.total), status: String(row.status),
    payment_status: String(row.payment_status), simulated: Boolean(row.simulated), created_at: iso(row.created_at),
    items: orderItems.filter((item) => item.order_id === row.id).map((item) => ({ product_id: String(item.product_id), product_name: String(item.product_name), quantity: Number(item.quantity), unit_price: amount(item.unit_price), amount: amount(item.amount) })),
  }))
  const livestock: FarmerLivestock[] = (livestockRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), tag_number: String(row.tag_number), name: String(row.name), species: String(row.species), breed: String(row.breed), age_years: amount(row.age_years), status: String(row.status),
  }))
  const appointments: FarmerAppointment[] = (appointmentRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), livestock_id: String(row.livestock_id), livestock_tag: String(row.livestock_tag), livestock_name: String(row.livestock_name),
    appointment_type: String(row.appointment_type), appointment_date: day(row.appointment_date), start_time: String(row.start_time).slice(0, 5),
    issue_description: String(row.issue_description), doctor_name: row.doctor_name ? String(row.doctor_name) : null, status: String(row.status),
    created_at: row.created_at ? iso(row.created_at) : null, updated_at: row.updated_at ? iso(row.updated_at) : null,
  }))
  const settingsRow = settingsRows.rows[0] as Record<string, unknown> | undefined
  const settings: FarmerSettings = {
    notification_preferences: { ...DEFAULT_NOTIFICATION_PREFERENCES, ...((settingsRow?.notification_preferences as Record<string, boolean> | undefined) ?? {}) },
    ui_preferences: { ...DEFAULT_UI_PREFERENCES, ...((settingsRow?.ui_preferences as Partial<FarmerSettings['ui_preferences']> | undefined) ?? {}) },
    livestock_preferences: { ...DEFAULT_LIVESTOCK_PREFERENCES, ...((settingsRow?.livestock_preferences as Record<string, boolean> | undefined) ?? {}) },
    bank_details: { bank_name: 'Demo account', account_last4: '0419', ifsc: '', verification_status: 'not_verified', change_request_status: 'none', demo_account: true, ...((settingsRow?.bank_details as Partial<FarmerSettings['bank_details']> | undefined) ?? {}), account_holder: profile.full_name },
  }
  const news: FarmerNewsItem[] = (newsRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), title: String(row.title), description: String(row.description), category: String(row.category), published_at: iso(row.published_at),
    issuing_organization: String(row.issuing_organization), source_label: String(row.source_label), is_demo: Boolean(row.is_demo),
  }))
  const schemes: FarmerScheme[] = (schemeRows.rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id), name: String(row.name), description: String(row.description), category: String(row.category), eligibility: String(row.eligibility),
    benefits: String(row.benefits), required_documents: Array.isArray(row.required_documents) ? row.required_documents.map(String) : [],
    application_procedure: String(row.application_procedure), source_label: String(row.source_label), official_url: row.official_url ? String(row.official_url) : null,
    deadline: row.deadline ? day(row.deadline) : null, is_verified: Boolean(row.is_verified), demo_content: true,
  }))
  const reportsByMonth = new Map<string, { quantity: number; earnings: number; sessions: number }>()
  for (const row of collections) {
    const key = row.collection_date.slice(0, 7)
    const current = reportsByMonth.get(key) ?? { quantity: 0, earnings: 0, sessions: 0 }
    current.quantity += Number(row.quantity_litres)
    current.earnings += Number(row.total_amount)
    current.sessions += 1
    reportsByMonth.set(key, current)
  }
  const reportQuantity = sum(collections, 'quantity_litres')
  const reportEarnings = sum(collections, 'total_amount')
  const completedPayments = payments.filter((row) => row.status === 'completed')
  const lastPayment = completedPayments[0] ?? null
  const byMilkType = { cow: 0, buffalo: 0 }
  const byShift = { morning: 0, evening: 0 }
  for (const row of collections) {
    byMilkType[row.milk_type] += Number(row.quantity_litres)
    byShift[row.session] += Number(row.quantity_litres)
  }

  return {
    profile,
    dashboard: {
      today, today_quantity: sum(todayRows, 'quantity_litres').toFixed(2), today_amount: sum(todayRows, 'total_amount').toFixed(2),
      morning_quantity: sum(todayRows.filter((row) => row.session === 'morning'), 'quantity_litres').toFixed(2),
      evening_quantity: sum(todayRows.filter((row) => row.session === 'evening'), 'quantity_litres').toFixed(2),
      current_month_quantity: sum(monthRows, 'quantity_litres').toFixed(2), current_month_earnings: sum(monthRows, 'total_amount').toFixed(2),
      total_earnings: sum(collections, 'total_amount').toFixed(2), paid_amount: completedPayments.reduce((total, row) => total + Number(row.net_payable), 0).toFixed(2),
      pending_amount: ledger.closing_balance, average_fat: average(monthRows, 'fat_percent').toFixed(2), average_snf: average(monthRows, 'snf_percent').toFixed(2),
      active_coupon_count: activeCoupons.length, unread_notifications: notifications.filter((row) => !row.is_read).length,
      recent_collections: collections.slice(0, 8), upcoming_appointments: appointments.filter((row) => row.appointment_date >= today && row.status !== 'cancelled').slice(0, 5),
      recent_notifications: notifications.slice(0, 5), last_completed_payment: lastPayment,
    },
    collections, payments, passbook: ledger, products, coupons, cart: { items: cartItems, subtotal: cartItems.reduce((total, row) => total + Number(row.amount), 0).toFixed(2), item_count: cartItems.reduce((total, row) => total + row.quantity, 0) },
    orders, livestock, appointments, notifications, settings,
    news, schemes,
    support_tickets: (ticketRows.rows as Record<string, unknown>[]).map((row) => ({ id: String(row.id), reference: String(row.reference), category: String(row.category), subject: String(row.subject), description: String(row.description), status: String(row.status), created_at: iso(row.created_at) } satisfies FarmerSupportTicket)),
    chat_history: (chatRows.rows as Record<string, unknown>[]).map((row) => ({ id: String(row.id), conversation_id: String(row.conversation_id), role: row.role as 'user' | 'assistant', message: String(row.message), created_at: iso(row.created_at) })),
    reports: {
      total_sessions: collections.length, total_quantity: reportQuantity.toFixed(2), total_earnings: reportEarnings.toFixed(2),
      average_fat: average(collections, 'fat_percent').toFixed(2), average_snf: average(collections, 'snf_percent').toFixed(2),
      by_milk_type: Object.fromEntries(Object.entries(byMilkType).map(([key, value]) => [key, value.toFixed(2)])),
      by_shift: Object.fromEntries(Object.entries(byShift).map(([key, value]) => [key, value.toFixed(2)])),
      monthly: [...reportsByMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, value]) => ({ month, quantity: value.quantity.toFixed(2), earnings: value.earnings.toFixed(2), sessions: value.sessions })),
      collections,
    },
    app_version: '1.0.0', demo_label: 'DEMO ACCOUNT — SYNTHETIC DATA',
  }
}

export type FarmerReportFilters = { dateFrom?: string | null; dateTo?: string | null; milkType?: string | null; shift?: string | null }

export async function getFarmerReport(filters: FarmerReportFilters) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/
  const dateFrom = filters.dateFrom && datePattern.test(filters.dateFrom) ? filters.dateFrom : null
  const dateTo = filters.dateTo && datePattern.test(filters.dateTo) ? filters.dateTo : null
  const milkType = filters.milkType === 'cow' || filters.milkType === 'buffalo' ? filters.milkType : null
  const shift = filters.shift === 'morning' || filters.shift === 'evening' ? filters.shift : null
  const result = await db.execute(sql`SELECT id, farmer_id, collection_number, receipt_id, sample_number, collection_center_id, collection_center, collected_at, collection_date, session, milk_type, quantity_litres, fat_percent, snf_percent, clr, rate_per_litre, total_amount, collection_mode, edited, status FROM kl_farmer_collections
    WHERE farmer_id = ${FARMER_USER_ID}
      AND (${dateFrom}::date IS NULL OR collection_date >= ${dateFrom}::date)
      AND (${dateTo}::date IS NULL OR collection_date <= ${dateTo}::date)
      AND (${milkType}::text IS NULL OR milk_type = ${milkType}::text)
      AND (${shift}::text IS NULL OR session = ${shift}::text)
    ORDER BY collected_at DESC`)
  const collections = (result.rows as Record<string, unknown>[]).map(collection)
  const total = (key: 'quantity_litres' | 'total_amount') => collections.reduce((value, row) => value + Number(row[key]), 0)
  const mean = (key: 'fat_percent' | 'snf_percent') => collections.length ? collections.reduce((value, row) => value + Number(row[key]), 0) / collections.length : 0
  const byMonth = new Map<string, { quantity: number; earnings: number; sessions: number }>()
  const byMilkType = { cow: 0, buffalo: 0 }
  const byShift = { morning: 0, evening: 0 }
  for (const row of collections) {
    const key = row.collection_date.slice(0, 7)
    const current = byMonth.get(key) ?? { quantity: 0, earnings: 0, sessions: 0 }
    current.quantity += Number(row.quantity_litres)
    current.earnings += Number(row.total_amount)
    current.sessions += 1
    byMonth.set(key, current)
    byMilkType[row.milk_type] += Number(row.quantity_litres)
    byShift[row.session] += Number(row.quantity_litres)
  }
  return {
    total_sessions: collections.length, total_quantity: total('quantity_litres').toFixed(2), total_earnings: total('total_amount').toFixed(2),
    average_fat: mean('fat_percent').toFixed(2), average_snf: mean('snf_percent').toFixed(2),
    by_milk_type: Object.fromEntries(Object.entries(byMilkType).map(([key, value]) => [key, value.toFixed(2)])),
    by_shift: Object.fromEntries(Object.entries(byShift).map(([key, value]) => [key, value.toFixed(2)])),
    monthly: [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, value]) => ({ month, quantity: value.quantity.toFixed(2), earnings: value.earnings.toFixed(2), sessions: value.sessions })),
    collections,
  }
}

export async function getFarmerCalendar(month: string, selectedDate: string | null, shift: string | null) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Invalid calendar month.')
  const start = `${month}-01`
  const [year, monthNumber] = month.split('-').map(Number)
  const end = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10)
  const validShift = shift === 'morning' || shift === 'evening' ? shift : null
  const [allRows, selectedRows] = await Promise.all([
    db.execute(sql`SELECT id, farmer_id, collection_number, receipt_id, sample_number, collection_center_id, collection_center, collected_at, collection_date, session, milk_type, quantity_litres, fat_percent, snf_percent, clr, rate_per_litre, total_amount, collection_mode, edited, status FROM kl_farmer_collections WHERE farmer_id = ${FARMER_USER_ID} AND collection_date >= ${start} AND collection_date <= ${end} ${validShift ? sql`AND session = ${validShift}` : sql``} ORDER BY collected_at DESC`),
    selectedDate && selectedDate >= start && selectedDate <= end
      ? db.execute(sql`SELECT id, farmer_id, collection_number, receipt_id, sample_number, collection_center_id, collection_center, collected_at, collection_date, session, milk_type, quantity_litres, fat_percent, snf_percent, clr, rate_per_litre, total_amount, collection_mode, edited, status FROM kl_farmer_collections WHERE farmer_id = ${FARMER_USER_ID} AND collection_date = ${selectedDate} ${validShift ? sql`AND session = ${validShift}` : sql``} ORDER BY collected_at DESC`)
      : Promise.resolve({ rows: [] }),
  ])
  const records = (allRows.rows as Record<string, unknown>[]).map(collection)
  const selectedRecords = (selectedRows.rows as Record<string, unknown>[]).map(collection)
  const totalQuantity = selectedRecords.reduce((total, row) => total + Number(row.quantity_litres), 0)
  const totalAmount = selectedRecords.reduce((total, row) => total + Number(row.total_amount), 0)
  const average = (key: 'fat_percent' | 'snf_percent') => selectedRecords.length ? selectedRecords.reduce((total, row) => total + Number(row[key]), 0) / selectedRecords.length : 0
  return { month, date_from: start, date_to: end, total: records.length, records, selected_date: selectedDate, selected_records: selectedRecords, summary: { total_quantity: totalQuantity.toFixed(2), total_amount: totalAmount.toFixed(2), average_fat: average('fat_percent').toFixed(2), average_snf: average('snf_percent').toFixed(2) } }
}
