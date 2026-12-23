'use client'

import Link from 'next/link'
import { ArrowUpRight, Bell, CheckCircle2, Clock3, Droplets, IndianRupee, MoreHorizontal, Users, Activity, ShieldCheck, CalendarClock, FileText } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { MilkTrendChart, QualityChart, RevenueChart, WeeklyChart, DistrictChart } from '@/components/portal/chart-widgets'
import { datasets, notifications, timeline } from '@/services/domain/data'
import type { RoleId, StatCardData } from '@/types'

function StatCards({ stats }: { stats: StatCardData[] }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map((s) => <Card key={s.label} className="overflow-hidden"><CardContent className="flex items-start justify-between p-5"><div><p className="text-sm text-muted-foreground">{s.label}</p><p className="mt-2 text-2xl font-bold tracking-tight">{s.value}</p>{s.delta && <p className={`mt-2 flex items-center gap-1 text-xs font-semibold ${s.trend === 'down' ? 'text-destructive' : 'text-success'}`}><ArrowUpRight className="size-3" />{s.delta}<span className="font-normal text-muted-foreground">vs last month</span></p>}{s.hint && <p className="mt-2 text-xs text-muted-foreground">{s.hint}</p>}</div><div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><s.icon className="size-5" /></div></CardContent></Card>)}</div>
}

function DashboardHeader({ eyebrow, title, description, roleId }: { eyebrow: string; title: string; description: string; roleId: RoleId }) {
  return <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="flex items-center gap-2"><p className="text-sm font-medium text-primary">{eyebrow}</p></div><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" render={<Link href={`/portal/${roleId}/reports`} />} nativeButton={false}><FileText data-icon="inline-start" />Export report</Button><Button size="sm" render={<Link href={`/portal/${roleId}/notifications`}><Bell data-icon="inline-start" />Notifications</Link>} nativeButton={false} /></div></div>
}

export function FarmerDashboard() {
  const stats: StatCardData[] = [
    { label: 'This month collection', value: '248.6 L', delta: '+12.8%', trend: 'up', icon: Droplets },
    { label: 'Pending payment', value: '₹4,820', hint: 'Expected by 05 Aug 2026', icon: IndianRupee },
    { label: 'Average fat', value: '4.2%', delta: '+0.3%', trend: 'up', icon: Activity },
    { label: 'Active animals', value: '08', hint: '1 appointment due', icon: Users },
  ]
  return <div className="flex flex-col gap-6"><DashboardHeader eyebrow="Wednesday, 30 July 2026" title="Good morning, Ramesh" description="Here is your dairy activity at a glance. Your collection is up 12.8% this month." roleId="farmer"/><StatCards stats={stats}/><div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]"><MilkTrendChart/><QualityChart/></div><div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]"><Card><CardHeader className="flex-row items-center justify-between pb-3"><div><CardTitle className="text-base">Recent activity</CardTitle><p className="mt-1 text-sm text-muted-foreground">Your latest dairy events</p></div><Button variant="ghost" size="sm" render={<Link href="/portal/farmer/milk-collection">View all <ArrowUpRight data-icon="inline-end" /></Link>} nativeButton={false} /></CardHeader><CardContent className="flex flex-col gap-0">{timeline.slice(0, 4).map((t, i) => <div key={t.title} className="flex gap-3 border-t border-border py-3 first:border-0"><div className={`mt-1 grid size-8 shrink-0 place-items-center rounded-full ${t.tone === 'success' ? 'bg-success/10 text-success' : t.tone === 'warning' ? 'bg-warning/15 text-warning-foreground' : 'bg-info/10 text-info'}`}><CheckCircle2 className="size-4" /></div><div className="min-w-0"><p className="text-sm font-medium">{t.title}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{t.desc}</p><p className="mt-1 text-[11px] text-muted-foreground">{t.time}</p></div></div>)}</CardContent></Card><Card><CardHeader className="flex-row items-center justify-between pb-3"><CardTitle className="text-base">Upcoming</CardTitle><CalendarClock className="size-4 text-muted-foreground" /></CardHeader><CardContent className="flex flex-col gap-3"><div className="rounded-xl bg-secondary p-3"><div className="flex items-center justify-between"><Badge>02 Aug</Badge><span className="text-xs text-muted-foreground">11:30 AM</span></div><p className="mt-2 text-sm font-semibold">Health checkup</p><p className="text-xs text-muted-foreground">Dr. Suresh Rao · Hosahalli</p></div><div className="rounded-xl bg-secondary p-3"><div className="flex items-center justify-between"><Badge variant="outline">05 Aug</Badge><span className="text-xs text-muted-foreground">Payment day</span></div><p className="mt-2 text-sm font-semibold">Cycle 34 settlement</p><p className="text-xs text-muted-foreground">Expected amount ₹4,820</p></div></CardContent></Card></div></div>
}

export function AdminDashboard({ roleId = 'super-admin' }: { roleId?: RoleId }) {
  const milk = datasets['milk-collection'].rows
  const farmers = datasets.farmers.rows
  const societies = datasets.societies.rows
  const payments = datasets.payments.rows
  const animals = datasets.animals.rows
  const policies = datasets.policies.rows
  const claims = datasets.claims.rows
  const collectionLitres = milk.reduce((sum, row) => sum + Number(row.litres ?? 0), 0)
  const payout = payments.reduce((sum, row) => sum + Number(row.net ?? 0), 0)
  const isState = roleId === 'state-admin'
  const isSociety = roleId === 'society-admin'
  const isDoctor = roleId === 'ai-doctor'
  const isInsurance = roleId === 'insurance-officer'
  const stats: StatCardData[] = isSociety ? [
    { label: 'Registered farmers', value: `${Math.min(farmers.length, 24)}`, hint: 'Assigned society records', icon: Users },
    { label: 'Today&apos;s collection', value: `${collectionLitres.toFixed(1)} L`, delta: '+8.4%', trend: 'up', icon: Droplets },
    { label: 'Payment register', value: `₹${payout.toLocaleString('en-IN')}`, hint: `${payments.length} linked transactions`, icon: IndianRupee },
    { label: 'Quality records', value: `${datasets['milk-quality'].rows.length}`, hint: 'Includes simulated analyzer readings', icon: Activity },
  ] : isState ? [
    { label: 'Assigned societies', value: `${societies.filter((row) => /Mandya|Hassan/i.test(String(row.district))).length}`, hint: 'Mandya and Hassan assigned scope', icon: ShieldCheck },
    { label: 'District collection', value: `${(collectionLitres * 2.4).toFixed(0)} L`, delta: '+11.8%', trend: 'up', icon: Droplets },
    { label: 'Payment monitoring', value: `${payments.length}`, hint: 'District payment records', icon: IndianRupee },
    { label: 'Farmers in scope', value: `${Math.min(farmers.length, 42)}`, delta: '+6.1%', trend: 'up', icon: Users },
  ] : isDoctor ? [
    { label: 'Registered animals', value: `${animals.length}`, hint: 'Authorized veterinary records', icon: Users },
    { label: 'Appointments', value: `${datasets.appointments.rows.length}`, hint: 'Scheduled and completed', icon: CalendarClock },
    { label: 'Treatment records', value: `${datasets.treatments.rows.length}`, icon: Activity },
    { label: 'Vaccinations due', value: `${datasets.vaccinations.rows.filter((row) => row.status !== 'Completed').length}`, hint: 'Follow-up reminders', icon: ShieldCheck },
  ] : isInsurance ? [
    { label: 'Active policies', value: `${policies.filter((row) => row.status === 'Active').length}`, icon: ShieldCheck },
    { label: 'Pending applications', value: `${datasets.applications.rows.filter((row) => row.status === 'In Review' || row.status === 'Submitted').length}`, hint: 'Document review queue', icon: FileText },
    { label: 'Active claims', value: `${claims.filter((row) => row.status === 'In Review' || row.status === 'Submitted').length}`, icon: Activity },
    { label: 'Renewals due', value: `${policies.filter((row) => row.status === 'Renewal').length}`, hint: 'Expiry alerts', icon: CalendarClock },
  ] : [
    { label: 'Total farmers', value: `${farmers.length}`, delta: '+8.4%', trend: 'up', icon: Users },
    { label: 'Milk collection records', value: `${collectionLitres.toFixed(1)} L`, delta: '+5.6%', trend: 'up', icon: Droplets },
    { label: 'Payments tracked', value: `₹${payout.toLocaleString('en-IN')}`, delta: '+12.2%', trend: 'up', icon: IndianRupee },
    { label: 'System uptime', value: '99.98%', hint: 'All configured services operational', icon: ShieldCheck },
  ]
  const title = isSociety ? 'Society performance dashboard' : isState ? 'District dairy intelligence' : isDoctor ? 'Animal health dashboard' : isInsurance ? 'Insurance operations dashboard' : 'National system overview'
  const desc = isSociety ? 'Monitor assigned society collection, farmer engagement, payments, and device readings.' : isState ? 'District-scoped operational view calculated from assigned society and collection records.' : isDoctor ? 'Track authorized animals, appointments, treatments, vaccinations, and follow-ups.' : isInsurance ? 'Review policies, applications, claims, and renewal activity from the demo register.' : 'A live operational overview of the KsheeraLink 360 ecosystem.'
  return <div className="flex flex-col gap-6"><DashboardHeader eyebrow={isSociety ? 'Hosahalli MPCS · Mandya' : isState ? 'Assigned district · Mandya' : isDoctor ? 'Veterinary services · Clinic' : isInsurance ? 'Livestock insurance · Desk' : 'System health · All regions'} title={title} description={desc} roleId={roleId}/><StatCards stats={stats}/><div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]"><RevenueChart/><DistrictChart/></div><div className="grid gap-4 xl:grid-cols-2"><WeeklyChart/><Card><CardHeader><CardTitle className="text-base">Recent activity</CardTitle><p className="text-sm text-muted-foreground">Records connected to this workspace</p></CardHeader><CardContent className="flex flex-col gap-3">{notifications.slice(0, 4).map((n) => <div key={n.id} className="flex items-start gap-3"><div className="mt-1 grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Bell className="size-3.5"/></div><div className="min-w-0 flex-1"><p className="text-sm font-medium">{n.title}</p><p className="mt-0.5 text-xs text-muted-foreground">{n.desc}</p></div><span className="shrink-0 text-[10px] text-muted-foreground">{n.time}</span></div>)}</CardContent></Card></div></div>
}

export function GenericDashboard({ roleId }: { roleId: RoleId }) {
  return <AdminDashboard roleId={roleId} />
}
