'use client'

import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { CalendarDays, ChevronLeft, ChevronRight, Droplets, LoaderCircle } from 'lucide-react'
import { apiClient } from '@/services/api/client'
import type { FarmerCollection } from '@/services/api/farmer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, ErrorNotice, formatCurrency, formatDate, formatQuantity, getErrorMessage } from '@/components/portal/farmer-workspace-shared'

 type CalendarResponse = {
  month: string
  date_from: string
  date_to: string
  total: number
  records: FarmerCollection[]
  selected_date: string | null
  selected_records: FarmerCollection[]
  summary: {
    total_quantity: string
    total_amount: string
    average_fat: string
    average_snf: string
  }
}

function monthLabel(month: string) {
  if (!month) return ''
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`))
}

function toIso(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function shiftLabel(value: FarmerCollection['session']) {
  return value === 'morning' ? 'Morning' : 'Evening'
}

// The demo society is in Karnataka, so "today" follows IST instead of the viewer's UTC clock.
function istToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

export function MilkCollectionCalendar() {
  const [month, setMonth] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [shift, setShift] = useState<'all' | 'morning' | 'evening'>('all')

  useEffect(() => {
    // Open the demo account on its latest seeded month; Today remains available
    // for navigating to the current calendar month.
    const seededMonth = '2026-12'
    setMonth(seededMonth)
    setSelectedDate(`${seededMonth}-25`)
  }, [])

  const query = month ? `/farmers/me/milk-collections/calendar?month=${month}&selected_date=${selectedDate}${shift === 'all' ? '' : `&shift=${shift}`}` : null
  const { data, error, isLoading, mutate } = useSWR<CalendarResponse>(query, (url: string) => apiClient.get<CalendarResponse>(url), { revalidateOnFocus: false })
  const recordsByDate = useMemo(() => {
    const result = new Map<string, FarmerCollection[]>()
    for (const record of data?.records ?? []) result.set(record.collection_date, [...(result.get(record.collection_date) ?? []), record])
    return result
  }, [data?.records])

  const cells = useMemo(() => {
    if (!month) return []
    const [year, monthNumber] = month.split('-').map(Number)
    const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay()
    const days = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
    return [...Array(firstDay).fill(null), ...Array.from({ length: days }, (_, index) => toIso(year, monthNumber - 1, index + 1))]
  }, [month])

  function moveMonth(offset: number) {
    if (!month) return
    const [year, monthNumber] = month.split('-').map(Number)
    const next = new Date(Date.UTC(year, monthNumber - 1 + offset, 1))
    const nextMonth = `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`
    setMonth(nextMonth)
    setSelectedDate(`${nextMonth}-01`)
  }

  const selectedRecords = data?.selected_records ?? []
  const selectedSummary = data?.summary
  const today = istToday()

  return <Card>
    <CardHeader className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><CardTitle className="flex items-center gap-2"><CalendarDays className="size-5 text-primary" />Collection calendar</CardTitle><CardDescription>Select a date to view stored morning and evening collection records. Every entry is synthetic demo data, not a verified society weighment.</CardDescription></div>
        <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => { setMonth(today.slice(0, 7)); setSelectedDate(today) }}>Today</Button><Button size="sm" variant="ghost" onClick={() => { setSelectedDate(''); void mutate() }}>Clear selection</Button></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><Button aria-label="Previous month" size="icon-sm" variant="outline" onClick={() => moveMonth(-1)}><ChevronLeft /></Button><p className="min-w-36 text-center font-semibold">{monthLabel(month)}</p><Button aria-label="Next month" size="icon-sm" variant="outline" onClick={() => moveMonth(1)}><ChevronRight /></Button></div><div className="flex items-center gap-2"><label htmlFor="calendar-shift" className="text-sm text-muted-foreground">Shift</label><select id="calendar-shift" value={shift} onChange={(event) => setShift(event.target.value as typeof shift)} className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="all">All collections</option><option value="morning">Morning</option><option value="evening">Evening</option></select></div></div>
    </CardHeader>
    <CardContent className="flex flex-col gap-5">
      {error && <ErrorNotice message={getErrorMessage(error, 'Unable to load collection calendar.')} />}
      {isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Loading stored collection records…</p>}
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground" aria-label="Collection calendar">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="py-2 font-medium">{day}</div>)}
        {cells.map((dateValue, index) => {
          if (!dateValue) return <div key={`empty-${index}`} aria-hidden="true" />
          const dayRecords = recordsByDate.get(dateValue) ?? []
          const hasMorning = dayRecords.some((record) => record.session === 'morning')
          const hasEvening = dayRecords.some((record) => record.session === 'evening')
          const isSelected = selectedDate === dateValue
          const isToday = today === dateValue
          return <button key={dateValue} type="button" aria-label={`${formatDate(dateValue)}${dayRecords.length ? `, ${dayRecords.length} collection ${dayRecords.length === 1 ? 'entry' : 'entries'}` : ', no collection records'}`} aria-pressed={isSelected} onClick={() => setSelectedDate(dateValue)} className={`min-h-16 rounded-lg border p-1.5 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isSelected ? 'border-primary bg-primary/10' : isToday ? 'border-primary/50 bg-primary/5' : 'border-border/60'}`}><span className={`font-medium ${isToday ? 'text-primary' : ''}`}>{Number(dateValue.slice(-2))}</span>{dayRecords.length > 0 && <span className="mt-1 flex flex-col gap-1"><span className="flex gap-1" aria-hidden="true">{hasMorning && <span className="size-2 rounded-full bg-sky-500" />}{hasEvening && <span className="size-2 rounded-full bg-amber-500" />}</span><span className="sr-only">{hasMorning ? 'Morning recorded. ' : ''}{hasEvening ? 'Evening recorded.' : ''}</span></span>}</button>
        })}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-sky-500" />Morning</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-500" />Evening</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full border border-primary" />Today / selected</span></div>
      {selectedDate ? <div className="rounded-xl border bg-muted/20 p-4"><div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold">{formatDate(selectedDate)}</p><p className="text-xs text-muted-foreground">{selectedRecords.length ? `${selectedRecords.length} stored collection ${selectedRecords.length === 1 ? 'entry' : 'entries'}` : 'No milk collection records found for this date.'}</p></div>{selectedRecords.length > 0 && <Badge variant="secondary">{formatQuantity(selectedSummary?.total_quantity ?? '0')} · {formatCurrency(selectedSummary?.total_amount ?? '0')}</Badge>}</div>{selectedRecords.length > 0 ? <><div className="mb-4 grid gap-2 sm:grid-cols-4"><div><p className="text-xs text-muted-foreground">Total milk</p><p className="font-semibold">{formatQuantity(selectedSummary?.total_quantity ?? '0')}</p></div><div><p className="text-xs text-muted-foreground">Recorded amount</p><p className="font-semibold">{formatCurrency(selectedSummary?.total_amount ?? '0')}</p></div><div><p className="text-xs text-muted-foreground">Average fat</p><p className="font-semibold">{selectedSummary?.average_fat}%</p></div><div><p className="text-xs text-muted-foreground">Average SNF</p><p className="font-semibold">{selectedSummary?.average_snf}%</p></div></div><div className="grid gap-3 lg:grid-cols-2">{selectedRecords.map((record) => <div key={record.id} className="rounded-lg border bg-background p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="flex items-center gap-2 font-medium"><Droplets className="size-4 text-primary" />{shiftLabel(record.session)}</p><Badge variant="outline">{record.milk_type}</Badge></div><dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3"><div><dt className="text-xs text-muted-foreground">Sample</dt><dd>{record.sample_number}</dd></div><div><dt className="text-xs text-muted-foreground">Quantity</dt><dd>{formatQuantity(record.quantity_litres)}</dd></div><div><dt className="text-xs text-muted-foreground">Fat / SNF</dt><dd>{record.fat_percent}% / {record.snf_percent}%</dd></div><div><dt className="text-xs text-muted-foreground">CLR</dt><dd>{record.clr}</dd></div><div><dt className="text-xs text-muted-foreground">Rate</dt><dd>{formatCurrency(record.rate_per_litre)} / L</dd></div><div><dt className="text-xs text-muted-foreground">Amount</dt><dd className="font-semibold">{formatCurrency(record.total_amount)}</dd></div></dl></div>)}</div></> : <EmptyState title="No milk collection records" description="Choose another date or navigate to a month with stored collection records." icon={Droplets} />}</div> : <EmptyState title="Select a date" description="Choose a date to view its stored collection records and daily summary." icon={CalendarDays} />}
    </CardContent>
  </Card>
}
