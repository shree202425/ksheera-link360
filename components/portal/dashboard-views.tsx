'use client'

import Link from 'next/link'
import useSWR from 'swr'
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  CalendarClock,
  Dog,
  Droplets,
  FileText,
  IndianRupee,
  Inbox,
  RefreshCw,
  Users,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AdminEmptyState } from '@/components/portal/admin-empty-state'
import { findNavItem, getRole } from '@/lib/portal-config'
import { ADMIN_ROLE_META, type AdminRoleId } from '@/lib/admin-roles'
import type { RoleId } from '@/types'

interface OverviewMetric {
  key: string
  label: string
  value: number
}

interface OverviewResponse {
  available: boolean
  generatedAt: string | null
  metrics: OverviewMetric[]
  missing: string[]
  message?: string
  role: AdminRoleId
}

const METRIC_PRESENTATION: Record<string, { icon: typeof Users; dataset: string }> = {
  farmers_count: { icon: Users, dataset: 'farmers' },
  milk_collections_count: { icon: Droplets, dataset: 'milk-collection' },
  payments_count: { icon: IndianRupee, dataset: 'payments' },
  appointments_count: { icon: CalendarClock, dataset: 'appointments' },
  animals_count: { icon: Dog, dataset: 'animals' },
  insurance_policies_count: { icon: BadgeCheck, dataset: 'policies' },
}

async function fetchOverview(url: string): Promise<OverviewResponse> {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' })
  const payload = await response.json().catch(() => null) as (OverviewResponse & { message?: string }) | null
  if (!response.ok) throw new Error(payload?.message ?? 'Unable to load dashboard data.')
  return payload as OverviewResponse
}

export function AdminDashboard({ roleId = 'super-admin' }: { roleId?: RoleId }) {
  const adminRole: AdminRoleId = roleId === 'farmer' ? 'super-admin' : roleId
  const role = getRole(adminRole)!
  const meta = ADMIN_ROLE_META[adminRole]
  const { data, error, isLoading, mutate } = useSWR('/api/admin/overview', fetchOverview, { revalidateOnFocus: false })
  const reportsItem = findNavItem(adminRole, 'reports')
  const notificationsItem = findNavItem(adminRole, 'notifications')

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">{meta.label} · {meta.scope}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{meta.dashboardTitle}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Live counts from the database registers your role is authorised to read. Registers without a connected database source are left empty instead of showing sample data.
          </p>
        </div>
        <div className="flex gap-2">
          {reportsItem && <Button variant="outline" size="sm" render={<Link href={`/portal/${adminRole}/${reportsItem.slug}`} />} nativeButton={false}><FileText data-icon="inline-start" />Reports</Button>}
          {notificationsItem && <Button variant="outline" size="sm" render={<Link href={`/portal/${adminRole}/${notificationsItem.slug}`} />} nativeButton={false}><Bell data-icon="inline-start" />Notifications</Button>}
        </div>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading dashboard counts" role="status">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="flex items-start justify-between p-5">
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="size-10 rounded-xl" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && error && (
        <AdminEmptyState
          icon={AlertTriangle}
          title="Unable to load dashboard"
          description={error instanceof Error && error.message ? error.message : 'The dashboard could not be loaded for your role. No sample statistics are displayed.'}
        >
          <Button variant="outline" size="sm" onClick={() => void mutate()}><RefreshCw data-icon="inline-start" />Retry</Button>
        </AdminEmptyState>
      )}

      {!isLoading && !error && data && !data.available && (
        <AdminEmptyState
          icon={Inbox}
          title="No operational data available yet"
          description={data.message ?? 'Your dashboard will show live counts as soon as the authorised database registers are available. No sample or simulated statistics are shown.'}
        >
          <Button variant="outline" size="sm" onClick={() => void mutate()}><RefreshCw data-icon="inline-start" />Retry</Button>
        </AdminEmptyState>
      )}

      {!isLoading && !error && data && data.available && data.metrics.length === 0 && (
        <AdminEmptyState
          icon={Inbox}
          title="No records in the database yet"
          description={data.missing.length
            ? `The registers for this dashboard are not present in the database yet (${data.missing.map((table) => table.replace(/_/g, ' ')).join(', ')}). Counts will appear once records exist.`
            : 'The authorised database registers are reachable but contain no records for this role yet.'}
        >
          <Button variant="outline" size="sm" onClick={() => void mutate()}><RefreshCw data-icon="inline-start" />Refresh</Button>
        </AdminEmptyState>
      )}

      {!isLoading && !error && data && data.available && data.metrics.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.metrics.map((metric) => {
              const presentation = METRIC_PRESENTATION[metric.key]
              const Icon = presentation?.icon ?? FileText
              const targetSlug = presentation
                ? role.sections.flatMap((section) => section.items).find((item) => item.dataset === presentation.dataset)?.slug
                : undefined
              const card = (
                <Card key={metric.key} className={targetSlug ? 'transition-colors hover:border-primary/50' : undefined}>
                  <CardContent className="flex items-start justify-between gap-4 p-5">
                    <div className="min-w-0">
                      <p className="text-sm text-muted-foreground">{metric.label}</p>
                      <p className="mt-2 text-3xl font-bold tracking-tight">{metric.value.toLocaleString('en-IN')}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Live database records in your authorised scope</p>
                    </div>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                  </CardContent>
                </Card>
              )
              return targetSlug
                ? <Link key={metric.key} href={`/portal/${adminRole}/${targetSlug}`} className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{card}</Link>
                : card
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Counts are read from the administration database{data.generatedAt ? ` and computed at ${new Date(data.generatedAt).toLocaleString('en-IN')}` : ''}. Registers not listed above have no connected database source for this role yet.
          </p>
        </>
      )}
    </div>
  )
}
