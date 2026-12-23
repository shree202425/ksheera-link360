'use client'

import { useMemo, useState } from 'react'
import { ArrowDownToLine, CircleDollarSign, Droplets, FileText, Printer, ReceiptText, Search, Wallet } from 'lucide-react'
import type { FarmerWorkspace } from '@/services/api/farmer'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, ErrorNotice, MetricCard, SectionHeading, downloadCsv, formatCurrency, formatDate, formatDateTime } from '@/components/portal/farmer-workspace-shared'
import { RecordPagination } from '@/components/portal/record-pagination'

const PASSBOOK_PAGE_SIZE = 15

type PassbookPeriod = 'all' | 'this-month' | 'last-30' | 'last-90' | 'this-year' | 'custom'
type Direction = 'all' | 'credit' | 'debit'

const passbookPeriods: Array<{ value: PassbookPeriod; label: string }> = [
  { value: 'all', label: 'All time' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-30', label: 'Last 30 days' },
  { value: 'last-90', label: 'Last 90 days' },
  { value: 'this-year', label: 'This year' },
  { value: 'custom', label: 'Custom range' },
]

const selectClass = 'h-10 rounded-lg border border-input bg-background px-3 text-sm'

function toLocalDay(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value.slice(0, 10) : ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function periodRange(period: PassbookPeriod) {
  const today = new Date()
  const to = toLocalDay(today)
  if (period === 'this-month') return { from: toLocalDay(new Date(today.getFullYear(), today.getMonth(), 1)), to }
  if (period === 'this-year') return { from: toLocalDay(new Date(today.getFullYear(), 0, 1)), to }
  if (period === 'last-30' || period === 'last-90') {
    const start = new Date(today)
    start.setDate(start.getDate() - (period === 'last-30' ? 29 : 89))
    return { from: toLocalDay(start), to }
  }
  return { from: '', to: '' }
}

export function PassbookView({ workspace }: { workspace: FarmerWorkspace }) {
  const [period, setPeriod] = useState<PassbookPeriod>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [search, setSearch] = useState('')
  const [direction, setDirection] = useState<Direction>('all')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [page, setPage] = useState(1)
  const passbook = workspace.passbook
  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo)

  const ledger = useMemo(() => passbook.entries.map((entry) => ({ ...entry, day: toLocalDay(entry.date) })), [passbook.entries])

  // Balances follow the date range only; credits/debits follow every active filter. Both use the full ledger, not the visible page.
  const summary = useMemo(() => {
    const term = search.trim().toLowerCase()
    let opening = Number(passbook.opening_balance)
    let closing = opening
    let credits = 0
    let debits = 0
    const matches: typeof ledger = []
    for (const entry of ledger) {
      if (dateFrom && entry.day < dateFrom) { opening = Number(entry.balance_after); closing = opening; continue }
      if (dateTo && entry.day > dateTo) continue
      closing = Number(entry.balance_after)
      if (direction !== 'all' && entry.direction !== direction) continue
      if (term && !`${entry.type} ${entry.description} ${entry.reference_number}`.toLowerCase().includes(term)) continue
      matches.push(entry)
      if (entry.direction === 'credit') credits += Number(entry.amount)
      else debits += Number(entry.amount)
    }
    if (sortOrder === 'newest') matches.reverse()
    return { opening, closing, credits, debits, matches }
  }, [ledger, passbook.opening_balance, dateFrom, dateTo, direction, search, sortOrder])

  const entries = invalidRange ? [] : summary.matches
  const pages = Math.max(1, Math.ceil(entries.length / PASSBOOK_PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const firstIndex = (currentPage - 1) * PASSBOOK_PAGE_SIZE
  const pageRows = entries.slice(firstIndex, firstIndex + PASSBOOK_PAGE_SIZE)
  const hasFilters = period !== 'all' || Boolean(dateFrom || dateTo || search.trim()) || direction !== 'all'
  const periodLabel = passbookPeriods.find((item) => item.value === period)?.label ?? 'All time'

  function changePeriod(next: PassbookPeriod) {
    setPeriod(next)
    if (next !== 'custom') {
      const range = periodRange(next)
      setDateFrom(range.from)
      setDateTo(range.to)
    }
    setPage(1)
  }

  function changeDate(setter: (value: string) => void, value: string) {
    setter(value)
    setPeriod('custom')
    setPage(1)
  }

  function resetFilters() {
    setPeriod('all')
    setDateFrom('')
    setDateTo('')
    setSearch('')
    setDirection('all')
    setPage(1)
  }

  function exportEntries() {
    downloadCsv('farmer-passbook.csv', ['Date', 'Transaction', 'Type', 'Reference', 'Direction', 'Amount', 'Running balance'], entries.map((row) => [row.date, row.description, row.type, row.reference_number, row.direction, row.amount, row.balance_after]))
  }

  return <div className="flex flex-col gap-5">
    <SectionHeading
      title="Digital passbook"
      description="Review credits and debits from your stored dairy ledger. The opening balance carries forward into the selected period."
      actions={<div className="flex flex-wrap gap-2 print:hidden"><Button variant="outline" onClick={exportEntries} disabled={!entries.length}><ArrowDownToLine data-icon="inline-start" />Export CSV</Button><Button variant="outline" onClick={() => window.print()}><Printer data-icon="inline-start" />Print / Save PDF</Button></div>}
    />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Opening balance" value={formatCurrency(summary.opening)} detail={dateFrom ? `Balance before ${formatDate(dateFrom)}` : 'Balance before the first entry'} icon={Wallet} />
      <MetricCard label="Credits" value={formatCurrency(summary.credits)} detail={`${periodLabel} · all matching entries`} icon={Droplets} />
      <MetricCard label="Debits" value={formatCurrency(summary.debits)} detail={`${periodLabel} · all matching entries`} icon={ReceiptText} />
      <MetricCard label="Closing balance" value={formatCurrency(summary.closing)} detail={dateTo ? `Balance at end of ${formatDate(dateTo)}` : 'Current ledger balance'} icon={CircleDollarSign} />
    </div>
    <Card>
      <CardHeader>
        <CardTitle>Ledger activity</CardTitle>
        <CardDescription>{invalidRange ? 'Adjust the date range to view entries.' : `${entries.length} of ${passbook.entries.length} entries match. Milk collections post credits; completed simulated payments and deductions post debits.`}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FieldGroup className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 print:hidden">
          <Field><FieldLabel htmlFor="ledger-period">Period</FieldLabel><select id="ledger-period" value={period} onChange={(event) => changePeriod(event.target.value as PassbookPeriod)} className={selectClass}>{passbookPeriods.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></Field>
          <Field><FieldLabel htmlFor="ledger-from">From date</FieldLabel><Input id="ledger-from" type="date" value={dateFrom} onChange={(event) => changeDate(setDateFrom, event.target.value)} /></Field>
          <Field><FieldLabel htmlFor="ledger-to">To date</FieldLabel><Input id="ledger-to" type="date" value={dateTo} onChange={(event) => changeDate(setDateTo, event.target.value)} /></Field>
          <Field><FieldLabel htmlFor="ledger-direction">Direction</FieldLabel><select id="ledger-direction" value={direction} onChange={(event) => { setDirection(event.target.value as Direction); setPage(1) }} className={selectClass}><option value="all">Credits and debits</option><option value="credit">Credits only</option><option value="debit">Debits only</option></select></Field>
          <Field><FieldLabel htmlFor="ledger-sort">Sort by date</FieldLabel><select id="ledger-sort" value={sortOrder} onChange={(event) => { setSortOrder(event.target.value as 'newest' | 'oldest'); setPage(1) }} className={selectClass}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></Field>
          <Field><FieldLabel htmlFor="ledger-search">Search entries</FieldLabel><div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><Input id="ledger-search" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Description or reference" className="pl-9" /></div></Field>
        </FieldGroup>
        {hasFilters && <Button variant="ghost" size="sm" className="self-start print:hidden" onClick={resetFilters}>Clear filters</Button>}
        {invalidRange && <ErrorNotice message="Start date must be on or before end date." />}
        {pageRows.length ? <Table>
          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Transaction</TableHead><TableHead>Reference</TableHead><TableHead>Direction</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Running balance</TableHead></TableRow></TableHeader>
          <TableBody>{pageRows.map((row) => <TableRow key={row.id}>
            <TableCell className="whitespace-nowrap">{formatDateTime(row.date)}</TableCell>
            <TableCell><p className="font-medium">{row.description}</p><p className="text-xs capitalize text-muted-foreground">{row.type.replaceAll('_', ' ')}</p></TableCell>
            <TableCell className="font-mono text-xs">{row.reference_number}</TableCell>
            <TableCell><Badge variant={row.direction === 'credit' ? 'secondary' : 'outline'} className="capitalize">{row.direction}</Badge></TableCell>
            <TableCell className={row.direction === 'credit' ? 'whitespace-nowrap text-right font-medium text-primary' : 'whitespace-nowrap text-right font-medium'}>{row.direction === 'credit' ? '+' : '−'}{formatCurrency(row.amount)}</TableCell>
            <TableCell className="whitespace-nowrap text-right font-medium">{formatCurrency(row.balance_after)}</TableCell>
          </TableRow>)}</TableBody>
        </Table> : !invalidRange && <EmptyState title={hasFilters ? 'No entries match these filters' : 'No ledger activity yet'} description={hasFilters ? 'Try a different period, direction, or search term, or clear the filters.' : 'Saved collections and settled payments will appear here.'} icon={FileText} />}
        <RecordPagination page={currentPage} pages={pages} onPage={setPage} total={entries.length} pageSize={PASSBOOK_PAGE_SIZE} label="Passbook pages" />
      </CardContent>
    </Card>
  </div>
}
