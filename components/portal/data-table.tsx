'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { ArrowDown, ArrowUp, ChevronsUpDown, CloudOff, DatabaseZap, Download, Filter, Inbox, LockKeyhole, RefreshCw, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { AdminEmptyState } from '@/components/portal/admin-empty-state'
import type { RoleId } from '@/types'

interface AdminColumn {
  key: string
  header: string
  tone?: boolean
}

interface DataResponse {
  available: boolean
  source?: string
  records: Record<string, unknown>[]
  total: number
  columns: AdminColumn[]
  reason?: 'not-connected' | 'service-unavailable'
  message?: string
}

class ResourceError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ResourceError'
    this.status = status
  }
}

async function fetchResource(url: string): Promise<DataResponse> {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' })
  const payload = await response.json().catch(() => null) as (DataResponse & { message?: string }) | null
  if (!response.ok) throw new ResourceError(payload?.message ?? 'Unable to load this register.', response.status)
  return payload as DataResponse
}

const statusTone: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  active: 'success', paid: 'success', approved: 'success', verified: 'success', completed: 'success', healthy: 'success', settled: 'success',
  pending: 'warning', 'in review': 'warning', scheduled: 'warning', 'due soon': 'warning', draft: 'warning',
  rejected: 'danger', failed: 'danger', overdue: 'danger', expired: 'danger', sick: 'danger', cancelled: 'neutral',
  submitted: 'info', renewal: 'info', open: 'info', inactive: 'neutral', closed: 'neutral', archived: 'neutral',
}

function statusClass(value: string) {
  const tone = statusTone[value.trim().toLowerCase()] ?? 'neutral'
  return tone === 'success' ? 'bg-success/10 text-success border-success/20'
    : tone === 'warning' ? 'bg-warning/15 text-warning-foreground border-warning/20'
    : tone === 'danger' ? 'bg-destructive/10 text-destructive border-destructive/20'
    : tone === 'info' ? 'bg-info/10 text-info border-info/20'
    : 'bg-muted text-muted-foreground border-border'
}

function formatCell(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') return value.toLocaleString('en-IN')
  return String(value)
}

function csvValue(value: unknown) {
  if (value === null || value === undefined) return ''
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function deriveColumns(records: Record<string, unknown>[]): AdminColumn[] {
  const keys: string[] = []
  for (const record of records) {
    for (const key of Object.keys(record)) if (!keys.includes(key)) keys.push(key)
  }
  return keys.slice(0, 12).map((key) => ({ key, header: key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), tone: key === 'status' }))
}

export function DataTableView({ roleId, datasetKey, title, description }: { roleId?: RoleId; datasetKey: string; title: string; description?: string }) {
  const { data, error, isLoading, mutate } = useSWR<DataResponse, ResourceError>(`/api/admin/data/${datasetKey}`, fetchResource, { revalidateOnFocus: false })
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const pageSize = 8

  const records = useMemo(() => data?.records ?? [], [data])
  const columns = useMemo(() => {
    if (data?.columns?.length) return data.columns
    return deriveColumns(records)
  }, [data, records])

  const filtered = useMemo(() => {
    const next = records.filter((row) => {
      const matchesQuery = !query || Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(query.toLowerCase()))
      const matchesStatus = status === 'all' || String(row.status ?? '') === status
      return matchesQuery && matchesStatus
    })
    if (!sortKey) return next
    return [...next].sort((a, b) => {
      const av = String(a[sortKey] ?? '')
      const bv = String(b[sortKey] ?? '')
      return sortDir === 'asc' ? av.localeCompare(bv, undefined, { numeric: true }) : bv.localeCompare(av, undefined, { numeric: true })
    })
  }, [records, query, sortKey, sortDir, status])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const statuses = Array.from(new Set(records.map((row) => String(row.status ?? '')).filter(Boolean)))
  const sort = (key: string) => {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function exportCsv() {
    if (!filtered.length) return
    const lines = [
      columns.map((column) => csvValue(column.header)).join(','),
      ...filtered.map((row) => columns.map((column) => csvValue(row[column.key])).join(',')),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${datasetKey}-records.csv`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    toast.success('CSV export ready', { description: `${filtered.length} database records exported.` })
  }

  const header = (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
      <div>
        <CardTitle className="text-lg">{title}</CardTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          {description}
          {data?.available ? ` ${data.total.toLocaleString('en-IN')} database record${data.total === 1 ? '' : 's'} in your authorised scope.` : ''}
        </p>
      </div>
      {data?.available && (
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!filtered.length}>
          <Download data-icon="inline-start" />Export CSV
        </Button>
      )}
    </div>
  )

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <CardHeader className="gap-3 border-b border-border">{header}</CardHeader>
        <CardContent className="flex flex-col gap-3 p-6" role="status" aria-label="Loading records">
          {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}
        </CardContent>
      </Card>
    )
  }

  if (error) {
    if (error.status === 401) {
      return (
        <AdminEmptyState icon={LockKeyhole} title="Session expired" description="Sign in again to view this register.">
          <Button size="sm" render={<Link href={`/login/${roleId ?? 'super-admin'}?session=expired`} />} nativeButton={false}>Return to sign in</Button>
        </AdminEmptyState>
      )
    }
    if (error.status === 403) {
      return (
        <AdminEmptyState icon={LockKeyhole} title="Access restricted" description={error.message || 'This register is outside your role’s authorised scope.'}>
          <Button variant="outline" size="sm" render={<Link href={`/portal/${roleId ?? 'super-admin'}`} />} nativeButton={false}>Back to dashboard</Button>
        </AdminEmptyState>
      )
    }
    return (
      <AdminEmptyState icon={CloudOff} title="Live records are unavailable" description={error.message || 'This register could not be loaded. No sample data is displayed.'}>
        <Button variant="outline" size="sm" onClick={() => void mutate()}><RefreshCw data-icon="inline-start" />Retry</Button>
      </AdminEmptyState>
    )
  }

  if (!data || !data.available) {
    return (
      <AdminEmptyState
        icon={data?.reason === 'service-unavailable' ? CloudOff : DatabaseZap}
        title={data?.reason === 'service-unavailable' ? 'Live records are unavailable' : `${title} is not connected`}
        description={data?.message ?? 'This register is not connected to a live database source yet. Records will appear here automatically once one is available.'}
      >
        <Button variant="outline" size="sm" onClick={() => void mutate()}><RefreshCw data-icon="inline-start" />Retry</Button>
      </AdminEmptyState>
    )
  }

  if (!records.length) {
    return (
      <AdminEmptyState
        icon={Inbox}
        title="No records yet"
        description={`There are no ${title.toLowerCase()} records in the database for your authorised scope. Records will appear here once they are added.`}
      >
        <Button variant="outline" size="sm" onClick={() => void mutate()}><RefreshCw data-icon="inline-start" />Refresh</Button>
      </AdminEmptyState>
    )
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="gap-4 border-b border-border">
        {header}
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Search records..." className="pl-9" aria-label="Search records" />
          </div>
          {statuses.length > 0 && (
            <Select value={status} onValueChange={(value) => { setStatus(value ?? 'all'); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status"><Filter className="size-4 text-muted-foreground" /><SelectValue placeholder="All statuses" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {statuses.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="-mx-px overflow-x-auto overscroll-x-contain">
          <Table className="min-w-[720px]">
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key}>
                    <button type="button" className="inline-flex items-center gap-1 font-semibold hover:text-foreground" onClick={() => sort(column.key)}>
                      {column.header}
                      {column.key === sortKey ? (sortDir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ChevronsUpDown className="size-3 text-muted-foreground" />}
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((row, rowIndex) => (
                <TableRow key={String(row.id ?? row.identifier ?? rowIndex)}>
                  {columns.map((column) => {
                    const value = row[column.key]
                    if (column.tone) {
                      const text = formatCell(value)
                      return <TableCell key={column.key}>{text === '—' ? text : <Badge variant="outline" className={statusClass(text)}>{text}</Badge>}</TableCell>
                    }
                    const text = formatCell(value)
                    return <TableCell key={column.key}><span className="block max-w-[260px] truncate" title={text}>{text}</span></TableCell>
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {!filtered.length && (
          <div className="p-8 text-center text-sm text-muted-foreground">No records match your search or status filter.</div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-muted-foreground">
          <span>Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} matching records</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={currentPage <= 1}>Previous</Button>
            <span>Page {currentPage} of {totalPages}</span>
            <Button variant="outline" size="sm" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={currentPage >= totalPages}>Next</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
