'use client'

import { useState } from 'react'
import { useLanguage, LANGUAGES } from '@/components/providers/language-provider'
import Link from 'next/link'
import { Bot, CheckCircle2, FileText, HeartPulse, Landmark, MessageCircle, Plus, QrCode, Rocket, Save, Send, Settings2, ShieldCheck, Sparkles, Upload, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { DataTableView } from '@/components/portal/data-table'
import { AdminDashboard } from '@/components/portal/dashboard-views'
import { findNavItem, getRole } from '@/lib/portal-config'
import { FarmerWorkspace } from '@/components/portal/farmer-workspace'
import { canViewRoute } from '@/lib/permissions'
import { AccessControlPanel } from '@/components/portal/access-control-panel'
import { InsuranceOfficerWorkspace } from '@/components/portal/insurance-officer-workspace'
import type { RoleId } from '@/types'

const titles: Record<string, string> = {
  analytics: 'Analytics workspace', reports: 'Reports & exports', notifications: 'Notification center', settings: 'Workspace settings',
  schemes: 'Government schemes', chatbot: 'Ksheera AI assistant', help: 'Help center', roadmap: 'Upcoming features', passbook: 'Digital passbook', receipts: 'QR digital receipts',
  'animal-registration': 'Animal registration', 'qr-scanner': 'QR scanner', policy: 'Policy management', restore: 'Restore center', 'district-analytics': 'District comparison', 'society-analytics': 'Society comparison', 'milk-analytics': 'Milk production analytics', 'analytics-dashboard': 'Analytics dashboard', 'farmer-statistics': 'Farmer statistics', 'livestock-statistics': 'Livestock statistics', 'claim-verification': 'Claim verification', 'claim-approval': 'Claim approval', 'animal-history': 'Animal history', 'follow-up': 'Follow-up reports',
}

function PageHeader({ roleId, title, description }: { roleId: RoleId; title: string; description: string }) {
  return <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground"><Link href={`/portal/${roleId}`} className="hover:text-primary">Dashboard</Link><span>/</span><span>{title}</span></div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p></div><Button className="w-full shrink-0 sm:w-auto" onClick={() => window.dispatchEvent(new CustomEvent('ksheer-link-toast', { detail: 'Action completed' }))}><Plus data-icon="inline-start" />New action</Button></div>
}

function AnalyticsView({ roleId, title }: { roleId: RoleId; title: string }) {
  return <div className="flex flex-col gap-6"><PageHeader roleId={roleId} title={title} description="Explore operational trends, compare performance, and turn dairy network data into confident decisions." /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[['Collection index','86.4','+12.8%'],['Quality score','92.8','+4.2%'],['Active network','9,428','+2.1%'],['Revenue run-rate','₹186.4Cr','+14.2%']].map(([label,value,delta]) => <Card key={label}><CardContent className="p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p><p className="mt-2 text-xs font-semibold text-success">{delta} <span className="font-normal text-muted-foreground">vs previous period</span></p></CardContent></Card>)}</div><Card><CardHeader><CardTitle>Performance overview</CardTitle><CardDescription>Monthly operational index across the selected network.</CardDescription></CardHeader><CardContent><div className="flex h-64 items-end gap-3">{[44,58,52,68,64,82,74,92,86,97,88,100].map((height, i) => <div key={i} className="flex flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-primary/80 transition-all hover:bg-primary" style={{ height: `${height}%` }} /><span className="text-[10px] text-muted-foreground">{['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][i]}</span></div>)}</div></CardContent></Card></div>
}

function FormView({ roleId, title }: { roleId: RoleId; title: string }) {
  const [saved, setSaved] = useState(false)
  return <div className="flex flex-col gap-6"><PageHeader roleId={roleId} title={title} description="Complete the fields below. This form is ready to connect to the KsheeraLink FastAPI services." /><Card className="max-w-3xl"><CardHeader><CardTitle>Configuration details</CardTitle><CardDescription>Changes are illustrative in this frontend preview.</CardDescription></CardHeader><CardContent className="flex flex-col gap-5"><div className="grid gap-5 sm:grid-cols-2"><div className="flex flex-col gap-2"><Label htmlFor="name">Name</Label><Input id="name" placeholder="Enter a name" /></div><div className="flex flex-col gap-2"><Label htmlFor="reference">Reference ID</Label><Input id="reference" placeholder="KL-2026-0001" /></div></div><div className="flex flex-col gap-2"><Label htmlFor="notes">Notes</Label><Textarea id="notes" placeholder="Add context for your team..." /></div><div className="flex items-center justify-between border-t border-border pt-4"><p className="text-sm text-muted-foreground">All required fields are marked for review.</p><Button onClick={() => setSaved(true)}>{saved ? <CheckCircle2 data-icon="inline-start" /> : <Save data-icon="inline-start" />}{saved ? 'Saved to preview' : 'Save changes'}</Button></div></CardContent></Card></div>
}

function SupportView({ roleId, kind, title }: { roleId: RoleId; kind: 'chatbot' | 'help'; title: string }) {
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  if (kind === 'help') return <div className="flex flex-col gap-6"><PageHeader roleId={roleId} title={title} description="Find clear answers and connect with the KsheeraLink support team." /><div className="grid gap-4 md:grid-cols-3">{['Getting started','Payments & passbook','Animal health'].map((item) => <Card key={item} className="transition-transform hover:-translate-y-0.5"><CardHeader><CardTitle className="text-base">{item}</CardTitle><CardDescription>Browse helpful guides and common questions.</CardDescription></CardHeader><CardContent><Button variant="outline" size="sm">Browse guides</Button></CardContent></Card>)}</div><Card><CardHeader><CardTitle>Still need help?</CardTitle><CardDescription>Raise a support request and our team will follow up.</CardDescription></CardHeader><CardContent><Button>Contact support</Button></CardContent></Card></div>
  return <div className="flex min-h-[calc(100dvh-10rem)] flex-col gap-6"><PageHeader roleId={roleId} title={title} description="Ask Ksheera AI about milk collection, payments, animal health, and government services." /><Card className="flex min-h-[32rem] flex-1 flex-col"><CardHeader className="flex-row items-center gap-3 border-b border-border"><div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Bot /></div><div><CardTitle className="text-base">Ksheera AI</CardTitle><CardDescription>Online · Grounded in dairy operations</CardDescription></div><Badge className="ml-auto">AI assistant</Badge></CardHeader><CardContent className="flex flex-1 flex-col justify-between gap-6 p-6"><div className="max-w-xl rounded-2xl rounded-tl-sm bg-secondary p-4 text-sm leading-relaxed">Namaste. I can help you understand your latest collection, payment status, animal health reminders, or available schemes. What would you like to know?</div>{sent && <div className="ml-auto max-w-xl rounded-2xl rounded-tr-sm bg-primary p-4 text-sm text-primary-foreground">{message}</div>}<div className="flex gap-2 border-t border-border pt-4"><Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask about your dairy account..." onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229 && message.trim()) { setSent(true); setMessage('') } }} /><Button size="icon" aria-label="Send message" onClick={() => { if (message.trim()) { setSent(true); setMessage('') } }}><Send /></Button></div></CardContent></Card></div>
}

function FeatureView({ roleId, title, kind }: { roleId: RoleId; title: string; kind: string }) {
  const cards = kind === 'schemes' ? [['Kisan Credit Card','Interest support for eligible dairy farmers','₹1.6L eligible credit'],['Rashtriya Gokul Mission','Breed improvement and livestock support','Apply before 15 Aug'],['Dairy Entrepreneurship','Capital subsidy for new dairy units','Up to 25% subsidy']] : kind === 'roadmap' ? [['Mobile offline mode','Continue recording collection without connectivity','In development'],['Voice-first Kannada','Navigate key workflows with voice commands','Planned'],['Predictive payouts','Know expected payments before settlement','Coming soon']] : [['Receipt lookup','Scan your receipt QR code to view verified collection data','Ready to scan'],['Payment reference','PAY-44120','Settled 30 Jul 2026'],['Digital signature','Verified cooperative record','Valid']]
  return <div className="flex flex-col gap-6"><PageHeader roleId={roleId} title={title} description="A guided workspace for the KsheeraLink 360 ecosystem." /><div className="grid gap-4 md:grid-cols-3">{cards.map(([heading, body, meta]) => <Card key={heading} className="flex flex-col"><CardHeader><div className="mb-2 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">{kind === 'schemes' ? <Landmark /> : kind === 'roadmap' ? <Rocket /> : <QrCode />}</div><CardTitle className="text-base">{heading}</CardTitle><CardDescription>{body}</CardDescription></CardHeader><CardContent className="mt-auto"><Badge variant="secondary">{meta}</Badge></CardContent></Card>)}</div></div>
}

function PassbookView({ roleId, title }: { roleId: RoleId; title: string }) { return <div className="flex flex-col gap-6"><PageHeader roleId={roleId} title={title} description="A transparent record of credits, deductions, and your running dairy balance." /><div className="grid gap-4 sm:grid-cols-3"><Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Available balance</p><p className="mt-2 text-2xl font-bold">₹42,860</p></CardContent></Card><Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">This month credit</p><p className="mt-2 text-2xl font-bold">₹18,420</p></CardContent></Card><Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">Next settlement</p><p className="mt-2 text-2xl font-bold">05 Aug</p></CardContent></Card></div><DataTableView datasetKey="passbook" title="Recent transactions" description="Your latest digital passbook entries." /></div> }

function SettingsView({ roleId, title }: { roleId: RoleId; title: string }) { const { language, setLanguage } = useLanguage(); return <div className="flex flex-col gap-6"><PageHeader roleId={roleId} title={title} description="Manage preferences, notifications, and access controls for this workspace." /><Card className="max-w-3xl"><CardContent className="flex flex-col gap-5 p-6"><div className="flex items-center gap-4"><div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Settings2 /></div><div><p className="font-semibold">Profile & preferences</p><p className="text-sm text-muted-foreground">Your language preference is saved across Farmer Portal pages.</p></div></div><Separator /><div className="grid gap-4 sm:grid-cols-2"><div className="flex flex-col gap-2"><Label htmlFor="settings-name">Display name</Label><Input id="settings-name" defaultValue="Ramesh Kumar" /></div><div className="flex flex-col gap-2"><Label htmlFor="settings-language">Language</Label><select id="settings-language" value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="h-10 rounded-md border border-border bg-background px-3 text-sm">{LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></div></div><div className="flex items-center justify-between rounded-xl bg-secondary p-4"><div><p className="font-medium">Email notifications</p><p className="text-sm text-muted-foreground">Receive daily operational summaries.</p></div><Button variant="outline">Enabled</Button></div><Button className="self-start"><Save data-icon="inline-start" />Save preferences</Button></CardContent></Card></div> }

export function PortalContent({ roleId, slug }: { roleId: RoleId; slug: string }) {
  const { translate } = useLanguage()
  const role = getRole(roleId)
  const item = findNavItem(roleId, slug)
  if (!role || !item) return <Card><CardContent className="p-8">Page not found.</CardContent></Card>
  if (!canViewRoute(roleId, slug)) return <Card><CardContent className="flex flex-col gap-3 p-8"><ShieldCheck className="size-8 text-primary" /><h2 className="text-xl font-semibold">Access restricted</h2><p className="text-sm text-muted-foreground">This feature is outside your assigned organisational scope or role permissions.</p><Link href={`/portal/${roleId}`}><Button variant="outline">{translate('Return to dashboard')}</Button></Link></CardContent></Card>
  if (roleId === 'super-admin' && slug === 'permissions') return <AccessControlPanel />
  if (roleId === 'farmer') return <FarmerWorkspace slug={slug} />
  if (roleId === 'insurance-officer') {
    const insuranceSection = slug === 'dashboard' ? 'dashboard' : slug === 'applications' || slug === 'document-verification' ? 'applications' : slug === 'policies' || slug === 'renewal' ? 'policies' : slug === 'claim-verification' || slug === 'claim-assessment' || slug === 'settlement' ? 'claims' : slug === 'reports' ? 'reports' : null
    if (insuranceSection) return <InsuranceOfficerWorkspace section={insuranceSection} />
  }
  if (slug === 'dashboard') return <AdminDashboard roleId={roleId} />
  if (item.kind === 'table') return <DataTableView roleId={roleId} datasetKey={item.dataset ?? 'reports'} title={translate(item.label)} description={`Manage ${translate(item.label).toLowerCase()} records with search, filters, sorting, and exports.`} actionLabel={['reports','audit-logs'].includes(slug) ? 'Create report' : 'Add record'} />
  if (item.kind === 'analytics') return <AnalyticsView roleId={roleId} title={translate(item.label)} />
  if (item.kind === 'form') return <FormView roleId={roleId} title={translate(titles[slug] ?? item.label)} />
  if (item.kind === 'chatbot' || item.kind === 'help') return <SupportView roleId={roleId} kind={item.kind} title={titles[slug] ?? item.label} />
  if (item.kind === 'schemes' || item.kind === 'roadmap' || item.kind === 'receipts') return <FeatureView roleId={roleId} title={translate(titles[slug] ?? item.label)} kind={item.kind} />
  if (item.kind === 'passbook') return <PassbookView roleId={roleId} title={translate(item.label)} />
  return <SettingsView roleId={roleId} title={translate(item.label)} />
}
