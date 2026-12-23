'use client'

import Link from 'next/link'
import useSWR from 'swr'
import {
  BarChart3,
  Construction,
  Landmark,
  PlugZap,
  QrCode,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useLanguage, LANGUAGES } from '@/components/providers/language-provider'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { DataTableView } from '@/components/portal/data-table'
import { AdminDashboard } from '@/components/portal/dashboard-views'
import { AdminEmptyState } from '@/components/portal/admin-empty-state'
import { findNavItem, getRole } from '@/lib/portal-config'
import { FarmerWorkspace } from '@/components/portal/farmer-workspace'
import { canViewRoute } from '@/lib/permissions'
import { AccessControlPanel } from '@/components/portal/access-control-panel'
import type { RoleId } from '@/types'

const titles: Record<string, string> = {
  analytics: 'Analytics workspace', reports: 'Reports & exports', notifications: 'Notification center', settings: 'Workspace settings',
  schemes: 'Government schemes', receipts: 'QR digital receipts', 'animal-registration': 'Animal registration', 'farmer-registration': 'Farmer registration',
  'qr-scanner': 'Animal identification', policy: 'Policy management', restore: 'Restore center', 'district-analytics': 'District comparison',
  'society-analytics': 'Society comparison', 'milk-analytics': 'Milk production analytics', 'analytics-dashboard': 'Analytics dashboard',
  'farmer-statistics': 'Farmer statistics', 'livestock-statistics': 'Livestock statistics', 'policy-details': 'Policy details & coverage',
  'follow-up': 'Follow-up reports',
}

function PageHeader({ roleId, title, description }: { roleId: RoleId; title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href={`/portal/${roleId}`} className="hover:text-primary">Dashboard</Link>
        <span aria-hidden="true">/</span>
        <span>{title}</span>
      </div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

function AdminAnalyticsView({ roleId, title }: { roleId: RoleId; title: string }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader roleId={roleId} title={title} description="Operational analytics from connected database registers." />
      <AdminEmptyState
        icon={BarChart3}
        title="Analytics not connected yet"
        description="Analytics are calculated only from connected database registers. No metrics are available for this view yet, and no simulated charts or figures are shown."
      >
        <Button variant="outline" size="sm" render={<Link href={`/portal/${roleId}`} />} nativeButton={false}>Back to dashboard</Button>
      </AdminEmptyState>
    </div>
  )
}

function AdminUnavailableView({ roleId, title, kind }: { roleId: RoleId; title: string; kind: string }) {
  const copy = kind === 'form'
    ? { icon: Construction, title: `${title} is not connected yet`, description: 'This workflow is not connected to the administration API yet. No records are created or simulated on this page.' }
    : kind === 'schemes'
      ? { icon: Landmark, title: 'No scheme records available', description: 'Government scheme records are not available from a connected database source yet. Sample schemes are not shown.' }
      : kind === 'receipts'
        ? { icon: QrCode, title: 'No digital receipts available', description: 'No digital receipts are linked to your authorised scope yet. Sample receipts are not shown.' }
        : { icon: PlugZap, title: `${title} is not connected yet`, description: 'This module is not connected to a live database source yet. Sample records are not shown.' }
  const Icon = copy.icon
  return (
    <div className="flex flex-col gap-6">
      <PageHeader roleId={roleId} title={title} description="Live records and workflows for this module." />
      <AdminEmptyState icon={Icon} title={copy.title} description={copy.description}>
        <Button variant="outline" size="sm" render={<Link href={`/portal/${roleId}`} />} nativeButton={false}>Back to dashboard</Button>
      </AdminEmptyState>
    </div>
  )
}

interface SessionResponse {
  authenticated: boolean
  session?: {
    role: RoleId
    roleLabel: string
    name: string
    identifier: string
    scope: string
    demo: boolean
  }
}

async function fetchSession(url: string): Promise<SessionResponse> {
  const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' })
  return response.json()
}

function AdminSettingsView({ roleId, title }: { roleId: RoleId; title: string }) {
  const { language, setLanguage } = useLanguage()
  const { data, isLoading } = useSWR('/api/auth/session', fetchSession, { revalidateOnFocus: false })
  const session = data?.session
  return (
    <div className="flex flex-col gap-6">
      <PageHeader roleId={roleId} title={title} description="Review the signed-in administrator account and workspace preferences." />
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><UserRound className="size-4 text-primary" />Signed-in administrator</CardTitle>
          <CardDescription>Details are issued by the administrator sign-in service for this browser session.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {isLoading && <div className="flex flex-col gap-3"><Skeleton className="h-5 w-48" /><Skeleton className="h-5 w-64" /><Skeleton className="h-5 w-40" /></div>}
          {!isLoading && !session && <p className="text-sm text-muted-foreground">No active administrator session was found. Sign in again to view account details.</p>}
          {session && (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Name</dt><dd className="mt-1 font-medium">{session.name}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Administrator ID</dt><dd className="mt-1 font-medium break-all">{session.identifier}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Role</dt><dd className="mt-1 flex items-center gap-2 font-medium">{session.roleLabel}{session.demo && <Badge variant="secondary">Demo account</Badge>}</dd></div>
              <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Scope</dt><dd className="mt-1 font-medium">{session.scope}</dd></div>
            </dl>
          )}
          <Separator />
          <div className="flex flex-col gap-2 sm:max-w-xs">
            <Label htmlFor="admin-settings-language">Workspace language</Label>
            <select id="admin-settings-language" value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="h-10 rounded-md border border-border bg-background px-3 text-sm">
              {LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
            <p className="text-xs text-muted-foreground">Applies to navigation labels in this workspace.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function PortalContent({ roleId, slug }: { roleId: RoleId; slug: string }) {
  const { translate } = useLanguage()
  const role = getRole(roleId)
  const item = findNavItem(roleId, slug)
  if (!role || !item) return <Card><CardContent className="p-8">Page not found.</CardContent></Card>
  if (!canViewRoute(roleId, slug)) return <Card><CardContent className="flex flex-col gap-3 p-8"><ShieldCheck className="size-8 text-primary" /><h2 className="text-xl font-semibold">Access restricted</h2><p className="text-sm text-muted-foreground">This feature is outside your assigned organisational scope or role permissions.</p><Link href={`/portal/${roleId}`}><Button variant="outline">{translate('Return to dashboard')}</Button></Link></CardContent></Card>
  if (roleId === 'farmer') return <FarmerWorkspace slug={slug} />

  const title = translate(titles[slug] ?? item.label)
  if (slug === 'dashboard') return <AdminDashboard roleId={roleId} />
  if (slug === 'permissions') return <AccessControlPanel />
  if (item.kind === 'table') return <DataTableView roleId={roleId} datasetKey={item.dataset ?? slug} title={title} description={`Read-only records from the ${title.toLowerCase()} register within your authorised scope.`} />
  if (item.kind === 'analytics') return <AdminAnalyticsView roleId={roleId} title={title} />
  if (item.kind === 'settings') return <AdminSettingsView roleId={roleId} title={title} />
  if (item.kind === 'form') return <AdminUnavailableView roleId={roleId} title={title} kind="form" />
  if (item.kind === 'schemes' || item.kind === 'receipts' || item.kind === 'roadmap') return <AdminUnavailableView roleId={roleId} title={title} kind={item.kind} />
  return <AdminUnavailableView roleId={roleId} title={title} kind={item.kind} />
}
