'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { domainServices } from '@/services/domain/services'
import { ArrowDown, ArrowUp, ChevronsUpDown, Download, Filter, Plus, Search } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { SearchX } from 'lucide-react'
import { datasets, statusTone } from '@/services/domain/data'
import { toast } from 'sonner'
import type { RoleId } from '@/types'

function statusClass(value: string) {
  const tone = statusTone[value] ?? 'neutral'
  return tone === 'success' ? 'bg-success/10 text-success border-success/20' : tone === 'warning' ? 'bg-warning/15 text-warning-foreground border-warning/20' : tone === 'danger' ? 'bg-destructive/10 text-destructive border-destructive/20' : tone === 'info' ? 'bg-info/10 text-info border-info/20' : 'bg-muted text-muted-foreground border-border'
}

export function DataTableView({ roleId, datasetKey, title, description, actionLabel }: { roleId?: RoleId; datasetKey: string; title: string; description?: string; actionLabel?: string }) {
  const fallback = datasets[datasetKey] ?? datasets.reports
  const service = domainServices[datasetKey as keyof typeof domainServices]
  const { data: liveResource, error, isLoading, mutate } = useSWR(service ? `resource:${datasetKey}` : null, () => service.list(), { revalidateOnFocus: false })
  const sourceDataset = liveResource ? { columns: liveResource.columns, rows: liveResource.items } : fallback
  const scopedRows = useMemo(() => {
    if (!roleId || roleId === 'super-admin' || roleId === 'farmer') return sourceDataset.rows
    if (roleId === 'state-admin') {
      const districtRows = sourceDataset.rows.filter((row) => String(row.district ?? '').match(/Mandya|Hassan/i))
      return districtRows.length ? districtRows : sourceDataset.rows.slice(0, Math.max(8, Math.ceil(sourceDataset.rows.length * 0.35)))
    }
    if (roleId === 'society-admin') return sourceDataset.rows.slice(0, Math.max(8, Math.ceil(sourceDataset.rows.length * 0.2)))
    if (roleId === 'ai-doctor') return sourceDataset.rows.filter((row) => datasetKey === 'animals' || datasetKey === 'appointments' || datasetKey === 'treatments' || datasetKey === 'vaccinations').slice(0, 24)
    if (roleId === 'insurance-officer') return sourceDataset.rows.filter((row) => ['policies', 'applications', 'claims'].includes(datasetKey)).slice(0, 36)
    return sourceDataset.rows
  }, [datasetKey, roleId, sourceDataset.rows])
  const dataset = { columns: sourceDataset.columns, rows: scopedRows }
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)
  const pageSize = 8
  const filtered = useMemo(() => {
    const next = dataset.rows.filter((row) => {
      const matchesQuery = !query || Object.values(row).some((v) => String(v).toLowerCase().includes(query.toLowerCase()))
      const matchesStatus = status === 'all' || row.status === status
      return matchesQuery && matchesStatus
    })
    if (!sortKey) return next
    return [...next].sort((a, b) => {
      const av = String(a[sortKey] ?? '')
      const bv = String(b[sortKey] ?? '')
      return sortDir === 'asc' ? av.localeCompare(bv, undefined, { numeric: true }) : bv.localeCompare(av, undefined, { numeric: true })
    })
  }, [dataset.rows, query, sortKey, sortDir, status])
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const statuses = Array.from(new Set(dataset.rows.map((r) => String(r.status ?? '')))).filter(Boolean)
  const sort = (key: string) => { if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc'); else { setSortKey(key); setSortDir('asc') } }

  if (isLoading && !liveResource) return <Card><CardContent className="p-8 text-sm text-muted-foreground">Loading live records…</CardContent></Card>
  if (error && !liveResource) return <Card><CardContent className="flex flex-col items-start gap-3 p-8"><p className="text-sm font-medium text-destructive">Unable to load live records.</p><p className="text-sm text-muted-foreground">The live API did not return this resource. Check the backend URL, authentication, and endpoint permissions.</p><Button variant="outline" size="sm" onClick={() => void mutate()}>Retry connection</Button></CardContent></Card>
  return <Card className="overflow-hidden"><CardHeader className="gap-4 border-b border-border"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><div className="flex flex-wrap items-center gap-2"><CardTitle className="text-lg">{title}</CardTitle></div>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => toast.success('Export prepared', { description: 'Your CSV export is ready for download.' })}><Download data-icon="inline-start" />Export</Button>{actionLabel && <Button size="sm" onClick={() => toast.success(`${actionLabel} opened`)}><Plus data-icon="inline-start" />{actionLabel}</Button>}</div></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} placeholder="Search records..." className="pl-9"/></div><Select value={status} onValueChange={(v) => { setStatus(v ?? 'all'); setPage(1) }}><SelectTrigger className="w-full sm:w-44"><Filter className="size-4 text-muted-foreground"/><SelectValue placeholder="All statuses" /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div></CardHeader><CardContent className="p-0"><div className="-mx-px overflow-x-auto overscroll-x-contain"><Table className="min-w-[720px]"><TableHeader><TableRow>{dataset.columns.map((column) => <TableHead key={column.key} className={column.align === 'right' ? 'text-right' : ''}><button className="inline-flex items-center gap-1 font-semibold hover:text-foreground" onClick={() => sort(column.key)}>{column.header}{column.key === sortKey ? (sortDir === 'asc' ? <ArrowUp className="size-3"/> : <ArrowDown className="size-3"/>) : column.key !== 'status' ? <ChevronsUpDown className="size-3 text-muted-foreground/60"/> : null}</button></TableHead>)}</TableRow></TableHeader><TableBody>{visible.map((row, index) => <TableRow key={`${String(row.id ?? row.code ?? row.policy ?? index)}-${index}`}>{dataset.columns.map((column) => { const value = row[column.key]; const display = column.money ? `₹${Number(value).toLocaleString('en-IN')}` : String(value ?? '—'); return <TableCell key={column.key} className={column.align === 'right' ? 'text-right' : ''}>{column.tone ? <Badge variant="outline" className={statusClass(String(value))}>{display}</Badge> : column.key === 'id' || column.key === 'code' || column.key === 'policy' || column.key === 'tag' ? <span className="font-mono text-xs font-medium text-primary">{display}</span> : display}</TableCell> })}</TableRow>)}{visible.length === 0 && <TableRow><TableCell colSpan={dataset.columns.length}><Empty className="py-12"><EmptyHeader><EmptyMedia variant="icon"><SearchX /></EmptyMedia><EmptyTitle>No records found</EmptyTitle><EmptyDescription>Try changing your search or filter.</EmptyDescription></EmptyHeader></Empty></TableCell></TableRow>}</TableBody></Table></div><div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm sm:flex-row"><p className="text-xs text-muted-foreground">Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} records</p><div className="flex items-center gap-1"><Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button><span className="px-2 text-xs text-muted-foreground">Page {currentPage} of {totalPages}</span><Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button></div></div></CardContent></Card>
}
