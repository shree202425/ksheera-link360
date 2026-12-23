'use client'

import { type FormEvent, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { toast } from 'sonner'
import { QRCodeSVG } from 'qrcode.react'
import { Activity, ArrowDownToLine, CalendarDays, ChartColumn, CircleDollarSign, Clock3, Droplets, FileText, LoaderCircle, Milk, Printer, QrCode, ReceiptText, Search, Wallet } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import { apiClient } from '@/services/api/client'
import type { FarmerCollection, FarmerPayment, FarmerReport, FarmerWorkspace } from '@/services/api/farmer'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { EmptyState, ErrorNotice, MetricCard, SectionHeading, StatusBadge, downloadCsv, formatCurrency, formatDate, formatDateTime, formatQuantity, getErrorMessage, todayInputValue } from '@/components/portal/farmer-workspace-shared'
import { MilkCollectionCalendar } from '@/components/portal/milk-collection-calendar'
import { PassbookView } from '@/components/portal/farmer-passbook'
import { RecordPagination } from '@/components/portal/record-pagination'

export type FarmerRecordViewProps = { slug: string; title: string; workspace: FarmerWorkspace; refresh: () => Promise<unknown> }

type LedgerEntry = FarmerWorkspace['passbook']['entries'][number]
type PaymentReceipt = {
  farmer_id: string
  farmer_name: string
  payment_period: string
  total_milk_quantity: string | number
  gross_earnings: string | number
  deductions: Array<{ amount?: string | number; description?: string }>
  total_deductions: string | number
  net_payable: string | number
  settlement_date?: string | null
  payment_reference: string
  status: string
  dairy_society: string
  simulated: boolean
}

function collectionTimestampWithOffset(date: string, time: string) {
  const offset = -new Date().getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0')
  const minutes = String(Math.abs(offset) % 60).padStart(2, '0')
  return `${date}T${time}:00${sign}${hours}:${minutes}`
}

function DashboardView({ workspace }: { workspace: FarmerWorkspace }) {
  const dashboard = workspace.dashboard
  const isPreviewWorkspace = workspace.app_version === 'preview'
  const chartData = workspace.reports.monthly.map((item) => ({ month: item.month, quantity: Number(item.quantity), earnings: Number(item.earnings) })).slice(-8)
  const config = { quantity: { label: 'Milk quantity (L)', color: 'var(--chart-1)' }, earnings: { label: 'Earnings (₹)', color: 'var(--chart-2)' } } satisfies ChartConfig
  return <div className="flex flex-col gap-5">
    <SectionHeading title="Farmer dashboard" description={isPreviewWorkspace ? `Welcome, ${workspace.profile.full_name}. Preview mode is active; connect the backend to load your farmer records.` : `Welcome, ${workspace.profile.full_name}. Your collections, financial summaries, and services are calculated from your saved synthetic demonstration records.`} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Today’s collection" value={formatQuantity(dashboard.today_quantity)} detail={`Morning ${formatQuantity(dashboard.morning_quantity)} · Evening ${formatQuantity(dashboard.evening_quantity)}`} icon={Droplets} />
      <MetricCard label="Current month" value={formatQuantity(dashboard.current_month_quantity)} detail={`${formatCurrency(dashboard.current_month_earnings)} earned · simulated rate`} icon={Milk} />
      <MetricCard label="Paid to farmer" value={formatCurrency(dashboard.paid_amount)} detail="Completed simulated payments only" icon={CircleDollarSign} />
      <MetricCard label="Pending balance" value={formatCurrency(dashboard.pending_amount)} detail="Calculated from the passbook ledger" icon={Wallet} />
      <MetricCard label="Average fat" value={`${Number(dashboard.average_fat).toFixed(2)}%`} detail="Current month collection average" icon={Activity} />
      <MetricCard label="Average SNF" value={`${Number(dashboard.average_snf).toFixed(2)}%`} detail="Current month collection average" icon={ChartColumn} />
      <MetricCard label="Active coupons" value={String(dashboard.active_coupon_count)} detail="Synthetic offers from the demo catalogue" icon={ReceiptText} />
      <MetricCard label="Unread notifications" value={String(dashboard.unread_notifications)} detail="In-app notices; no external delivery claimed" icon={CalendarDays} />
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Card className="min-w-0">
        <CardHeader><CardTitle>Milk and earnings trend</CardTitle><CardDescription>{isPreviewWorkspace ? 'Connect the backend to load your collection history.' : 'Monthly totals from the same stored collection records used in reports.'}</CardDescription></CardHeader>
        <CardContent>{chartData.length ? <ChartContainer config={config} className="aspect-auto h-72 w-full"><LineChart data={chartData} accessibilityLayer margin={{ left: 8, right: 12, top: 12 }}><CartesianGrid vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} /><YAxis yAxisId="quantity" tickLine={false} axisLine={false} width={42} /><YAxis yAxisId="earnings" orientation="right" tickLine={false} axisLine={false} width={52} /><ChartTooltip content={<ChartTooltipContent />} /><Line yAxisId="quantity" dataKey="quantity" type="monotone" stroke="var(--color-quantity)" strokeWidth={2.5} dot={false} /><Line yAxisId="earnings" dataKey="earnings" type="monotone" stroke="var(--color-earnings)" strokeWidth={2.5} dot={false} /></LineChart></ChartContainer> : <EmptyState title="No collection history yet" description="Saved milk collections will appear here." icon={Droplets} />}</CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader><CardTitle>Today’s collection</CardTitle><CardDescription>{formatDate(dashboard.today)} · amounts use the configurable demo rate rule.</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-3"><div className="flex items-center justify-between rounded-lg bg-muted/40 p-3"><span className="text-sm">Morning</span><span className="font-semibold">{formatQuantity(dashboard.morning_quantity)}</span></div><div className="flex items-center justify-between rounded-lg bg-muted/40 p-3"><span className="text-sm">Evening</span><span className="font-semibold">{formatQuantity(dashboard.evening_quantity)}</span></div><div className="flex items-center justify-between border-t pt-3"><span className="text-sm text-muted-foreground">Collection value</span><span className="font-semibold">{formatCurrency(dashboard.today_amount)}</span></div><div className="flex flex-wrap gap-2 pt-2"><Button render={<Link href="/portal/farmer/milk-collection" />} nativeButton={false}>View collections</Button><Button variant="outline" render={<Link href="/portal/farmer/passbook" />} nativeButton={false}>Open passbook</Button></div></CardContent>
      </Card>
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="min-w-0"><CardHeader><CardTitle>Recent collections</CardTitle><CardDescription>Latest records from your registered collection centre.</CardDescription></CardHeader><CardContent>{dashboard.recent_collections.length ? <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Shift / type</TableHead><TableHead>Quantity</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader><TableBody>{dashboard.recent_collections.slice(0, 6).map((row) => <TableRow key={row.id}><TableCell>{formatDate(row.collection_date)}</TableCell><TableCell className="capitalize">{row.session} · {row.milk_type}</TableCell><TableCell>{formatQuantity(row.quantity_litres)}</TableCell><TableCell className="text-right font-medium">{formatCurrency(row.total_amount)}</TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No collections recorded" description="Your next saved collection will appear in this list." icon={Droplets} />}</CardContent></Card>
      <Card className="min-w-0"><CardHeader><CardTitle>My Appointments and notifications</CardTitle><CardDescription>Appointment booking is coming soon. Existing request records are not presented as confirmed visits.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><p className="text-sm text-muted-foreground">My Appointments is an upcoming module. No veterinary appointment is available to manage here.</p>{dashboard.recent_notifications.length ? <div className="flex flex-col gap-2 border-t pt-3">{dashboard.recent_notifications.slice(0, 3).map((item) => <div key={item.id}><p className="text-sm font-medium">{item.title}</p><p className="line-clamp-2 text-xs text-muted-foreground">{item.message}</p></div>)}</div> : <p className="text-sm text-muted-foreground">No in-app notifications.</p>}<Button variant="outline" size="sm" className="self-start" render={<Link href="/portal/farmer/appointments" />} nativeButton={false}>View My Appointments</Button></CardContent></Card>
    </div>
  </div>
}

function CollectionView({ workspace, refresh }: Omit<FarmerRecordViewProps, 'slug' | 'title'>) {
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [shift, setShift] = useState('all')
  const [milkType, setMilkType] = useState('all')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [collectionDate, setCollectionDate] = useState(todayInputValue)
  const [collectionTime, setCollectionTime] = useState('06:30')
  const [session, setSession] = useState<'morning' | 'evening'>('morning')
  const [type, setType] = useState<'cow' | 'buffalo'>('cow')
  const [quantity, setQuantity] = useState('10')
  const [fat, setFat] = useState('4.0')
  const [snf, setSnf] = useState('8.5')
  const [clr, setClr] = useState('28.5')
  const filtered = useMemo(() => workspace.collections.filter((row) => {
    const term = search.trim().toLowerCase()
    return (!term || `${row.collection_number} ${row.receipt_id} ${row.collection_center}`.toLowerCase().includes(term))
      && (!dateFrom || row.collection_date >= dateFrom)
      && (!dateTo || row.collection_date <= dateTo)
      && (shift === 'all' || row.session === shift)
      && (milkType === 'all' || row.milk_type === milkType)
  }).sort((a, b) => sortOrder === 'newest' ? b.collected_at.localeCompare(a.collected_at) : a.collected_at.localeCompare(b.collected_at)), [workspace.collections, search, dateFrom, dateTo, shift, milkType, sortOrder])
  const pageSize = 12
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize)

  async function createCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError('')
    setSaving(true)
    try {
      const collectedAt = new Date(collectionTimestampWithOffset(collectionDate, collectionTime))
      if (Number.isNaN(collectedAt.getTime())) throw new Error('Choose a valid collection date and time.')
      await apiClient.post('/farmers/me/milk-collections', {
        collection_center_id: workspace.profile.collection_center_id,
        collected_at: collectionTimestampWithOffset(collectionDate, collectionTime),
        session,
        milk_type: type,
        quantity_litres: Number(quantity),
        fat_percent: Number(fat),
        snf_percent: Number(snf),
        clr: Number(clr),
      })
      await refresh()
      setShowForm(false)
      setPage(1)
      toast.success('Demo collection saved and added to your ledger.')
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save this collection.')
      setActionError(message)
      toast.error(message)
    } finally { setSaving(false) }
  }

  return <div className="flex flex-col gap-5">
    <SectionHeading title="Daily milk collection" description="Search and filter your stored synthetic collection entries. Rates and amounts are generated for demonstration and are not official KMF calculations." actions={<Button variant="outline" onClick={() => downloadCsv('farmer-collections.csv', ['Collection', 'Receipt', 'Date', 'Shift', 'Milk type', 'Quantity (L)', 'Fat %', 'SNF %', 'CLR', 'Rate per litre', 'Amount', 'Mode'], filtered.map((row) => [row.collection_number, row.receipt_id, row.collection_date, row.session, row.milk_type, row.quantity_litres, row.fat_percent, row.snf_percent, row.clr, row.rate_per_litre, row.total_amount, row.collection_mode]))}><ArrowDownToLine data-icon="inline-start" />Export CSV</Button>} />
    <MilkCollectionCalendar />
    <div className="grid gap-3 sm:grid-cols-3"><MetricCard label="Total records" value={String(workspace.reports.total_sessions)} detail="All saved demo sessions" icon={Droplets} /><MetricCard label="Total collected" value={formatQuantity(workspace.reports.total_quantity)} detail="Historical collection volume" icon={Milk} /><MetricCard label="Total earnings" value={formatCurrency(workspace.reports.total_earnings)} detail="Calculated from stored records" icon={CircleDollarSign} /></div>
    {showForm && <Card><CardHeader><CardTitle>Record a simulated collection</CardTitle><CardDescription>This saves a backend record and ledger credit. It does not represent a live society weighment.</CardDescription></CardHeader><CardContent>{actionError && <div className="mb-4"><ErrorNotice message={actionError} /></div>}<form onSubmit={createCollection} className="flex flex-col gap-5"><FieldGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Field><FieldLabel htmlFor="collection-date">Collection date</FieldLabel><Input id="collection-date" type="date" required value={collectionDate} onChange={(event) => setCollectionDate(event.target.value)} /></Field><Field><FieldLabel htmlFor="collection-time">Time</FieldLabel><Input id="collection-time" type="time" required value={collectionTime} onChange={(event) => setCollectionTime(event.target.value)} /></Field><Field><FieldLabel htmlFor="collection-shift">Shift</FieldLabel><select id="collection-shift" value={session} onChange={(event) => setSession(event.target.value as 'morning' | 'evening')} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="morning">Morning</option><option value="evening">Evening</option></select></Field><Field><FieldLabel htmlFor="collection-type">Milk type</FieldLabel><select id="collection-type" value={type} onChange={(event) => setType(event.target.value as 'cow' | 'buffalo')} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="cow">Cow</option><option value="buffalo">Buffalo</option></select></Field><Field><FieldLabel htmlFor="collection-quantity">Quantity (L)</FieldLabel><Input id="collection-quantity" type="number" min="0.001" max="10000" step="0.001" required value={quantity} onChange={(event) => setQuantity(event.target.value)} /></Field><Field><FieldLabel htmlFor="collection-fat">Fat %</FieldLabel><Input id="collection-fat" type="number" min="0" max="100" step="0.01" required value={fat} onChange={(event) => setFat(event.target.value)} /></Field><Field><FieldLabel htmlFor="collection-snf">SNF %</FieldLabel><Input id="collection-snf" type="number" min="0" max="100" step="0.01" required value={snf} onChange={(event) => setSnf(event.target.value)} /></Field><Field><FieldLabel htmlFor="collection-clr">CLR</FieldLabel><Input id="collection-clr" type="number" min="0" step="0.01" required value={clr} onChange={(event) => setClr(event.target.value)} /></Field></FieldGroup><div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? <><LoaderCircle className="animate-spin" data-icon="inline-start" />Saving</> : 'Save collection'}</Button><Button type="button" variant="outline" onClick={() => setShowForm(false)} disabled={saving}>Cancel</Button></div></form></CardContent></Card>}
    <Card><CardHeader><CardTitle>Collection history</CardTitle><CardDescription>Showing {filtered.length} matching records from your authenticated farmer account.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><FieldGroup className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6"><Field><FieldLabel htmlFor="collection-search">Search records</FieldLabel><Input id="collection-search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Collection or receipt no." /></Field><Field><FieldLabel htmlFor="collection-from">From date</FieldLabel><Input id="collection-from" type="date" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1) }} /></Field><Field><FieldLabel htmlFor="collection-to">To date</FieldLabel><Input id="collection-to" type="date" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1) }} /></Field><Field><FieldLabel htmlFor="collection-filter-shift">Shift</FieldLabel><select id="collection-filter-shift" value={shift} onChange={(event) => { setShift(event.target.value); setPage(1) }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">All shifts</option><option value="morning">Morning</option><option value="evening">Evening</option></select></Field><Field><FieldLabel htmlFor="collection-filter-type">Milk type</FieldLabel><select id="collection-filter-type" value={milkType} onChange={(event) => { setMilkType(event.target.value); setPage(1) }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">All types</option><option value="cow">Cow</option><option value="buffalo">Buffalo</option></select></Field><Field><FieldLabel htmlFor="collection-sort">Sort by date</FieldLabel><select id="collection-sort" value={sortOrder} onChange={(event) => { setSortOrder(event.target.value as 'newest' | 'oldest'); setPage(1) }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></Field></FieldGroup>{pageRows.length ? <><Table><TableHeader><TableRow><TableHead>Date / shift</TableHead><TableHead>Type</TableHead><TableHead>Qty / quality</TableHead><TableHead>Rate</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Receipt</TableHead></TableRow></TableHeader><TableBody>{pageRows.map((row) => <TableRow key={row.id}><TableCell><p className="font-medium">{formatDate(row.collection_date)}</p><p className="text-xs capitalize text-muted-foreground">{row.session}</p></TableCell><TableCell className="capitalize">{row.milk_type}</TableCell><TableCell><p>{formatQuantity(row.quantity_litres)}</p><p className="text-xs text-muted-foreground">Fat {row.fat_percent}% · SNF {row.snf_percent}% · CLR {row.clr}</p></TableCell><TableCell>{formatCurrency(row.rate_per_litre)}/L</TableCell><TableCell><StatusBadge status={row.status} /></TableCell><TableCell className="text-right font-medium">{formatCurrency(row.total_amount)}</TableCell><TableCell className="text-right"><Button size="sm" variant="ghost" render={<Link href={`/portal/farmer/receipts?receipt_id=${encodeURIComponent(row.receipt_id)}`} />} nativeButton={false}>View <QrCode data-icon="inline-end" /></Button></TableCell></TableRow>)}</TableBody></Table><RecordPagination page={Math.min(page, pages)} pages={pages} onPage={setPage} /></> : <EmptyState title="No matching collections" description="Adjust your filters or save a new simulated collection." icon={Search} />}</CardContent></Card>
  </div>
}

function PaymentsView({ workspace, refresh }: { workspace: FarmerWorkspace; refresh: () => Promise<unknown> }) {
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [workingId, setWorkingId] = useState('')
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  const [actionError, setActionError] = useState('')
  const filtered = useMemo(() => workspace.payments.filter((item) => {
    const term = search.trim().toLowerCase()
    return (!term || item.payment_reference.toLowerCase().includes(term))
      && (status === 'all' || item.status === status)
      && (!dateFrom || item.period_end >= dateFrom)
      && (!dateTo || item.period_start <= dateTo)
  }), [workspace.payments, search, status, dateFrom, dateTo])
  const pageSize = 10
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageRows = filtered.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize)

  async function showReceipt(payment: FarmerPayment) {
    setActionError('')
    setWorkingId(payment.id)
    const periodCollections = workspace.collections.filter((item) => item.collection_date >= payment.period_start && item.collection_date <= payment.period_end)
    setReceipt({
      farmer_id: workspace.profile.farmer_id,
      farmer_name: workspace.profile.full_name,
      payment_period: `${formatDate(payment.period_start)} – ${formatDate(payment.period_end)}`,
      total_milk_quantity: periodCollections.reduce((total, item) => total + Number(item.quantity_litres), 0).toFixed(2),
      gross_earnings: payment.gross_earnings,
      deductions: [],
      total_deductions: payment.total_deductions,
      net_payable: payment.net_payable,
      settlement_date: payment.settlement_date,
      payment_reference: payment.payment_reference,
      status: payment.status,
      dairy_society: workspace.profile.society,
      simulated: payment.simulated,
    })
    setWorkingId('')
  }

  async function completeDemoPayment(paymentId: string) {
    setActionError('')
    setWorkingId(paymentId)
    try {
      await apiClient.patch(`/payments/${encodeURIComponent(paymentId)}/demo-complete`, {})
      await refresh()
      toast.success('Payment updated in the demo ledger. No bank transfer was made.')
    } catch (error) { const message = getErrorMessage(error, 'Unable to update this simulated payment.'); setActionError(message); toast.error(message) }
    finally { setWorkingId('') }
  }

  return <div className="flex flex-col gap-5"><SectionHeading title="Payment management" description="Review saved synthetic payment periods and receipts. Any status-change action is simulated and never initiates a bank transfer." />
    <div className="grid gap-3 sm:grid-cols-3"><MetricCard label="Total milk earnings" value={formatCurrency(workspace.dashboard.total_earnings)} detail="From saved collection records" icon={CircleDollarSign} /><MetricCard label="Paid amount" value={formatCurrency(workspace.dashboard.paid_amount)} detail="Net amount in completed simulated payments" icon={Wallet} /><MetricCard label="Pending balance" value={formatCurrency(workspace.dashboard.pending_amount)} detail="Ledger balance after recorded debits" icon={Clock3} /></div>
    {actionError && <ErrorNotice message={actionError} />}
    {receipt && <Card><CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><CardTitle className="break-words">Payment receipt · {receipt.payment_reference}</CardTitle><CardDescription>{receipt.dairy_society} · {receipt.payment_period}</CardDescription></div><Button variant="outline" size="sm" onClick={() => window.print()}><Printer data-icon="inline-start" />Print / Save PDF</Button></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><div><p className="text-xs text-muted-foreground">Farmer</p><p className="font-medium">{receipt.farmer_name}</p></div><div><p className="text-xs text-muted-foreground">Milk collected</p><p className="font-medium">{formatQuantity(receipt.total_milk_quantity)}</p></div><div><p className="text-xs text-muted-foreground">Gross earnings</p><p className="font-medium">{formatCurrency(receipt.gross_earnings)}</p></div><div><p className="text-xs text-muted-foreground">Deductions</p><p className="font-medium">{formatCurrency(receipt.total_deductions)}</p></div><div><p className="text-xs text-muted-foreground">Net payable</p><p className="font-medium">{formatCurrency(receipt.net_payable)}</p></div><div><p className="text-xs text-muted-foreground">Settlement date</p><p className="font-medium">{formatDate(receipt.settlement_date)}</p></div><div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={receipt.status} /></div><div><p className="text-xs text-muted-foreground">Payment source</p><p className="font-medium">{receipt.simulated ? 'Simulated · no bank transfer' : 'Not specified'}</p></div></CardContent></Card>}
    <Card><CardHeader><CardTitle>Payment history</CardTitle><CardDescription>{filtered.length} records scoped to your farmer account.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><FieldGroup className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Field><FieldLabel htmlFor="payment-search">Search reference</FieldLabel><Input id="payment-search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="PAY-…" /></Field><Field><FieldLabel htmlFor="payment-status">Status</FieldLabel><select id="payment-status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">All statuses</option><option value="pending">Pending</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="failed">Failed</option></select></Field><Field><FieldLabel htmlFor="payment-from">Period from</FieldLabel><Input id="payment-from" type="date" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1) }} /></Field><Field><FieldLabel htmlFor="payment-to">Period to</FieldLabel><Input id="payment-to" type="date" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1) }} /></Field></FieldGroup>{pageRows.length ? <><Table><TableHeader><TableRow><TableHead>Payment period</TableHead><TableHead>Reference</TableHead><TableHead>Gross / deductions</TableHead><TableHead>Net payable</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader><TableBody>{pageRows.map((item) => <TableRow key={item.id}><TableCell>{formatDate(item.period_start)} – {formatDate(item.period_end)}</TableCell><TableCell className="font-mono text-xs">{item.payment_reference}<p className="mt-1 font-sans text-[11px] text-muted-foreground">{item.payment_method}</p></TableCell><TableCell>{formatCurrency(item.gross_earnings)}<p className="text-xs text-muted-foreground">− {formatCurrency(item.total_deductions)}</p></TableCell><TableCell className="font-medium">{formatCurrency(item.net_payable)}</TableCell><TableCell><StatusBadge status={item.status} />{item.simulated && <p className="mt-1 text-[10px] text-muted-foreground">Simulated</p>}</TableCell><TableCell><div className="flex justify-end gap-1"><Button size="sm" variant="ghost" disabled={workingId === item.id} onClick={() => void showReceipt(item)}>{workingId === item.id ? 'Loading…' : 'Receipt'}</Button>{process.env.NODE_ENV !== 'production' && item.status === 'pending' && <Button size="sm" variant="outline" disabled={workingId === item.id} onClick={() => void completeDemoPayment(item.id)}>Complete demo</Button>}</div></TableCell></TableRow>)}</TableBody></Table><RecordPagination page={Math.min(page, pages)} pages={pages} onPage={setPage} /></> : <EmptyState title="No payments match these filters" description="Payment records will appear here when they exist in your account." icon={Wallet} />}</CardContent></Card>
  </div>
}

function ReceiptsView({ workspace }: { workspace: FarmerWorkspace }) {
  const [selectedId, setSelectedId] = useState('')
  const [search, setSearch] = useState('')
  const [origin, setOrigin] = useState('')
  const [page, setPage] = useState(1)
  useEffect(() => {
    setOrigin(window.location.origin)
    const receiptId = new URLSearchParams(window.location.search).get('receipt_id')
    if (receiptId) setSelectedId(receiptId)
  }, [])
  const record = workspace.collections.find((item) => item.receipt_id === selectedId) ?? null
  const matching = workspace.collections.filter((item) => !search || `${item.receipt_id} ${item.collection_number} ${item.collection_date}`.toLowerCase().includes(search.toLowerCase()))
  const pageSize = 12
  const pages = Math.max(1, Math.ceil(matching.length / pageSize))
  const pageRows = matching.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize)
  const receiptUrl = record && origin ? `${origin}/portal/farmer/receipts?receipt_id=${encodeURIComponent(record.receipt_id)}` : ''
  function selectReceipt(receiptId: string) {
    setSelectedId(receiptId)
    const url = new URL(window.location.href)
    url.searchParams.set('receipt_id', receiptId)
    window.history.replaceState(null, '', url)
  }

  return <div className="flex flex-col gap-5"><SectionHeading title="QR digital receipts" description="Each QR code points to one authenticated receipt identifier. Scanning does not reveal other farmer records." actions={<Button variant="outline" onClick={() => downloadCsv('farmer-receipts.csv', ['Receipt', 'Collection', 'Date', 'Shift', 'Milk type', 'Quantity (L)', 'Fat %', 'SNF %', 'CLR', 'Rate per litre', 'Amount'], workspace.collections.map((item) => [item.receipt_id, item.collection_number, item.collection_date, item.session, item.milk_type, item.quantity_litres, item.fat_percent, item.snf_percent, item.clr, item.rate_per_litre, item.total_amount]))}><ArrowDownToLine data-icon="inline-start" />Export list</Button>} />
    {selectedId && (record ? <Card className="farmer-print-receipt"><CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><CardTitle>Collection receipt</CardTitle><CardDescription>{record.receipt_id} · {record.collection_number}</CardDescription></div><Button className="print:hidden" variant="outline" size="sm" onClick={() => window.print()}><Printer data-icon="inline-start" />Print receipt</Button></CardHeader><CardContent className="grid gap-6 md:grid-cols-[1fr_auto]"><div className="grid gap-4 sm:grid-cols-2">{[['Farmer ID', workspace.profile.farmer_id], ['Farmer', workspace.profile.full_name], ['Collection centre', record.collection_center], ['Collected at', formatDateTime(record.collected_at)], ['Shift', record.session], ['Milk type', record.milk_type], ['Quantity', formatQuantity(record.quantity_litres)], ['Fat', `${record.fat_percent}%`], ['SNF', `${record.snf_percent}%`], ['CLR', record.clr], ['Rate per litre', formatCurrency(record.rate_per_litre)], ['Total amount', formatCurrency(record.total_amount)], ['Reference', record.collection_number], ['Mode', `${record.collection_mode} · simulated data`]].map(([label, value]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="font-medium capitalize">{value}</p></div>)}</div>{receiptUrl && <div className="flex flex-col items-center gap-2 rounded-xl border p-4"><QRCodeSVG value={receiptUrl} size={144} level="M" title={`QR code for receipt ${record.receipt_id}`} /><p className="max-w-40 text-center text-xs text-muted-foreground">Authenticated receipt link</p></div>}</CardContent></Card> : <EmptyState title="Receipt not found" description="The receipt ID is invalid or is not associated with this farmer account." icon={QrCode} />)}
    <Card className="print:hidden"><CardHeader><CardTitle>Saved collection receipts</CardTitle><CardDescription>Select a stored Neon collection to display its farmer-scoped receipt.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><Field><FieldLabel htmlFor="receipt-search">Search receipts</FieldLabel><Input id="receipt-search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Receipt or collection number" /></Field>{pageRows.length ? <><Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Receipt</TableHead><TableHead>Session</TableHead><TableHead>Quantity</TableHead><TableHead className="text-right">Amount</TableHead><TableHead /></TableRow></TableHeader><TableBody>{pageRows.map((item) => <TableRow key={item.id}><TableCell>{formatDate(item.collection_date)}</TableCell><TableCell className="font-mono text-xs">{item.receipt_id}</TableCell><TableCell className="capitalize">{item.session}</TableCell><TableCell>{formatQuantity(item.quantity_litres)}</TableCell><TableCell className="text-right">{formatCurrency(item.total_amount)}</TableCell><TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => selectReceipt(item.receipt_id)}><QrCode data-icon="inline-start" />Open</Button></TableCell></TableRow>)}</TableBody></Table><RecordPagination page={Math.min(page, pages)} pages={pages} onPage={setPage} /></> : <EmptyState title="No receipts found" description="Saved collection receipts will be listed here." icon={ReceiptText} />}</CardContent></Card>
  </div>
}

function ReportsView({ workspace }: { workspace: FarmerWorkspace }) {
  const [draftFrom, setDraftFrom] = useState('')
  const [draftTo, setDraftTo] = useState('')
  const [draftType, setDraftType] = useState('all')
  const [draftShift, setDraftShift] = useState('all')
  const [applied, setApplied] = useState({ from: '', to: '', type: 'all', shift: 'all' })
  const params = new URLSearchParams()
  if (applied.from) params.set('date_from', applied.from)
  if (applied.to) params.set('date_to', applied.to)
  if (applied.type !== 'all') params.set('milk_type', applied.type)
  if (applied.shift !== 'all') params.set('shift', applied.shift)
  const suffix = params.toString()
  const { data, error, isLoading } = useSWR<FarmerReport>(`/farmers/me/reports${suffix ? `?${suffix}` : ''}`, (url: string) => apiClient.get<FarmerReport>(url), { fallbackData: workspace.reports, revalidateOnFocus: false })
  const report = data ?? workspace.reports
  const chartData = report.monthly.map((item) => ({ month: item.month, quantity: Number(item.quantity), earnings: Number(item.earnings) }))
  const typeData = Object.entries(report.by_milk_type).map(([name, value]) => ({ name, quantity: Number(value) }))
  const config = { quantity: { label: 'Quantity (L)', color: 'var(--chart-1)' }, earnings: { label: 'Earnings (₹)', color: 'var(--chart-2)' } } satisfies ChartConfig
  const typeConfig = { quantity: { label: 'Quantity (L)', color: 'var(--chart-3)' } } satisfies ChartConfig
  const invalidRange = applied.from && applied.to && applied.from > applied.to

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setApplied({ from: draftFrom, to: draftTo, type: draftType, shift: draftShift })
  }

  return <div className="flex flex-col gap-5"><SectionHeading title="Reports" description="Reports query the same saved collection records as the dashboard and receipts. Filtered rows can be exported as Excel-compatible CSV or printed to PDF." actions={<><Button variant="outline" onClick={() => downloadCsv('farmer-collection-report.csv', ['Collection', 'Date', 'Shift', 'Milk type', 'Quantity (L)', 'Fat %', 'SNF %', 'Amount'], report.collections.map((item) => [item.collection_number, item.collection_date, item.session, item.milk_type, item.quantity_litres, item.fat_percent, item.snf_percent, item.total_amount]))}><ArrowDownToLine data-icon="inline-start" />Export CSV</Button><Button variant="outline" onClick={() => window.print()}><Printer data-icon="inline-start" />Print / Save PDF</Button></>} />
    {error && <ErrorNotice message={getErrorMessage(error, 'Unable to load this report.')} />}
    <Card><CardHeader><CardTitle>Report filters</CardTitle><CardDescription>Choose a period, milk type, and shift; the backend recalculates totals from stored records.</CardDescription></CardHeader><CardContent><form onSubmit={applyFilters} className="flex flex-col gap-4"><FieldGroup className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Field><FieldLabel htmlFor="report-from">From date</FieldLabel><Input id="report-from" type="date" value={draftFrom} onChange={(event) => setDraftFrom(event.target.value)} /></Field><Field><FieldLabel htmlFor="report-to">To date</FieldLabel><Input id="report-to" type="date" value={draftTo} onChange={(event) => setDraftTo(event.target.value)} /></Field><Field><FieldLabel htmlFor="report-type">Milk type</FieldLabel><select id="report-type" value={draftType} onChange={(event) => setDraftType(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">All types</option><option value="cow">Cow</option><option value="buffalo">Buffalo</option></select></Field><Field><FieldLabel htmlFor="report-shift">Shift</FieldLabel><select id="report-shift" value={draftShift} onChange={(event) => setDraftShift(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="all">All shifts</option><option value="morning">Morning</option><option value="evening">Evening</option></select></Field></FieldGroup><Button type="submit" className="self-start" disabled={Boolean(draftFrom && draftTo && draftFrom > draftTo)}>Apply filters</Button></form></CardContent></Card>
    {invalidRange && <ErrorNotice message="Start date must be on or before end date." />}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Sessions" value={String(report.total_sessions)} detail="Matching stored records" icon={CalendarDays} /><MetricCard label="Milk quantity" value={formatQuantity(report.total_quantity)} detail="Across filtered sessions" icon={Droplets} /><MetricCard label="Milk earnings" value={formatCurrency(report.total_earnings)} detail="Demo-rate calculation" icon={CircleDollarSign} /><MetricCard label="Average fat / SNF" value={`${Number(report.average_fat).toFixed(2)}% / ${Number(report.average_snf).toFixed(2)}%`} detail="Filtered quality averages" icon={Activity} /></div>
    {isLoading && <p className="text-sm text-muted-foreground">Updating report…</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"><Card className="min-w-0"><CardHeader><CardTitle>Monthly collection and earnings</CardTitle><CardDescription>Each value is derived by the backend from matching records.</CardDescription></CardHeader><CardContent>{chartData.length ? <ChartContainer config={config} className="aspect-auto h-72 w-full"><LineChart data={chartData} accessibilityLayer margin={{ left: 8, right: 8, top: 12 }}><CartesianGrid vertical={false} /><XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} /><YAxis yAxisId="quantity" tickLine={false} axisLine={false} width={42} /><YAxis yAxisId="earnings" orientation="right" tickLine={false} axisLine={false} width={52} /><ChartTooltip content={<ChartTooltipContent />} /><Line yAxisId="quantity" dataKey="quantity" type="monotone" stroke="var(--color-quantity)" strokeWidth={2.5} dot={false} /><Line yAxisId="earnings" dataKey="earnings" type="monotone" stroke="var(--color-earnings)" strokeWidth={2.5} dot={false} /></LineChart></ChartContainer> : <EmptyState title="No report data for this selection" description="Try a broader date range or remove one of the filters." icon={ChartColumn} />}</CardContent></Card><Card className="min-w-0"><CardHeader><CardTitle>Milk type comparison</CardTitle><CardDescription>Quantity by type for the selected report.</CardDescription></CardHeader><CardContent>{report.total_sessions ? <ChartContainer config={typeConfig} className="aspect-auto h-72 w-full"><BarChart data={typeData} layout="vertical" accessibilityLayer margin={{ left: 4, right: 12 }}><CartesianGrid horizontal={false} /><XAxis type="number" dataKey="quantity" hide /><YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={76} /><Tooltip cursor={false} content={<ChartTooltipContent hideLabel />} /><Bar dataKey="quantity" fill="var(--color-quantity)" radius={6} /></BarChart></ChartContainer> : <EmptyState title="No milk type totals" description="Matching collection records will appear here." icon={ChartColumn} />}</CardContent></Card></div>
    <Card><CardHeader><CardTitle>Report records</CardTitle><CardDescription>Collection rows used in the summaries above.</CardDescription></CardHeader><CardContent>{report.collections.length ? <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Shift</TableHead><TableHead>Milk type</TableHead><TableHead>Quantity</TableHead><TableHead>Fat / SNF</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader><TableBody>{report.collections.slice(0, 100).map((item) => <TableRow key={item.id}><TableCell>{formatDate(item.collection_date)}</TableCell><TableCell className="capitalize">{item.session}</TableCell><TableCell className="capitalize">{item.milk_type}</TableCell><TableCell>{formatQuantity(item.quantity_litres)}</TableCell><TableCell>{item.fat_percent}% / {item.snf_percent}%</TableCell><TableCell className="text-right">{formatCurrency(item.total_amount)}</TableCell></TableRow>)}</TableBody></Table> : <EmptyState title="No collection records" description="Filtered report rows will be shown here." icon={FileText} />}</CardContent></Card>
  </div>
}

export function FarmerRecordViews(props: FarmerRecordViewProps) {
  if (props.slug === 'dashboard') return <DashboardView workspace={props.workspace} />
  if (props.slug === 'milk-collection') return <CollectionView workspace={props.workspace} refresh={props.refresh} />
  if (props.slug === 'passbook') return <PassbookView workspace={props.workspace} />
  if (props.slug === 'payments') return <PaymentsView workspace={props.workspace} refresh={props.refresh} />
  if (props.slug === 'receipts') return <ReceiptsView workspace={props.workspace} />
  return <ReportsView workspace={props.workspace} />
}
