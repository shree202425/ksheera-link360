'use client'

import type { ReactNode } from 'react'
import { CircleAlert, Clock3, type LucideIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/services/api/client'

export function SectionHeading({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm text-muted-foreground">Farmer workspace</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p></div>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>
}

export function ComingSoonNotice({ title, description }: { title: string; description: string }) {
  return <Card>
    <CardHeader>
      <div className="mb-1 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Clock3 aria-hidden="true" /></div>
      <CardTitle>{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent><Badge variant="outline">Coming soon</Badge></CardContent>
  </Card>
}

export function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail?: string; icon: LucideIcon }) {
  return <Card><CardHeader className="grid-cols-[minmax(0,1fr)_auto] items-start gap-3 pb-2"><div className="min-w-0"><CardDescription>{label}</CardDescription><CardTitle className="mt-1 break-words text-2xl">{value}</CardTitle></div><div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon aria-hidden="true" /></div></CardHeader>{detail && <CardContent className="pt-0 text-xs text-muted-foreground">{detail}</CardContent>}</Card>
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <Alert variant="destructive"><CircleAlert aria-hidden="true" /><AlertTitle>Could not load this information</AlertTitle><AlertDescription>{message}{onRetry && <button type="button" onClick={onRetry} className="ml-2 font-medium underline underline-offset-4">Try again</button>}</AlertDescription></Alert>
}

export function EmptyState({ title, description, icon: Icon }: { title: string; description: string; icon?: LucideIcon }) {
  return <Empty className="min-h-48 rounded-xl border"><EmptyHeader>{Icon && <EmptyMedia variant="icon"><Icon aria-hidden="true" /></EmptyMedia>}<EmptyTitle>{title}</EmptyTitle><EmptyDescription>{description}</EmptyDescription></EmptyHeader></Empty>
}

export function WorkspaceLoading() {
  return <div className="flex flex-col gap-5" role="status" aria-label="Loading farmer workspace"><div className="flex flex-col gap-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-8 w-72" /><Skeleton className="h-4 w-full max-w-xl" /></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28 rounded-xl" />)}</div><Skeleton className="h-80 rounded-xl" /></div>
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return fallback
}

export function formatCurrency(value: string | number | null | undefined) {
  const amount = Number(value ?? 0)
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number.isFinite(amount) ? amount : 0)
}

export function formatQuantity(value: string | number | null | undefined, digits = 3) {
  const amount = Number(value ?? 0)
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(Number.isFinite(amount) ? amount : 0)} L`
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
  return Number.isNaN(parsed.getTime()) ? '—' : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(parsed)
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '—'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '—' : new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(parsed)
}

export function todayInputValue() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const escape = (value: string | number | null | undefined) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const csv = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase().replaceAll('_', ' ')
  const variant = ['completed', 'paid', 'active', 'confirmed'].includes(normalized) ? 'secondary' : ['failed', 'rejected', 'cancelled', 'expired'].includes(normalized) ? 'destructive' : 'outline'
  return <Badge variant={variant}>{normalized.replace(/\b\w/g, (letter) => letter.toUpperCase())}</Badge>
}
