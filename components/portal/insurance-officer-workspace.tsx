'use client'

import { useMemo, useState } from 'react'
import { Activity, BadgeCheck, ClipboardCheck, FileText, Search, ShieldCheck, Siren } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { datasets } from '@/services/domain/data'

type InsuranceSection = 'dashboard' | 'applications' | 'policies' | 'claims' | 'reports'

const statusStyles: Record<string, string> = {
  Approved: 'bg-success/10 text-success border-success/20', Active: 'bg-success/10 text-success border-success/20',
  Submitted: 'bg-info/10 text-info border-info/20', 'In Review': 'bg-warning/15 text-warning-foreground border-warning/20',
  Renewal: 'bg-warning/15 text-warning-foreground border-warning/20', Rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  Settled: 'bg-muted text-muted-foreground border-border', Expired: 'bg-muted text-muted-foreground border-border',
}

function Metric({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof ShieldCheck }) {
  return <Card><CardContent className="flex items-start justify-between p-5"><div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div><div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></div></CardContent></Card>
}

export function InsuranceOfficerWorkspace({ section = 'dashboard' }: { section?: InsuranceSection }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const applications = datasets.applications.rows
  const policies = datasets.policies.rows
  const claims = datasets.claims.rows
  const rows = section === 'applications' ? applications : section === 'policies' ? policies : claims
  const filtered = useMemo(() => rows.filter((row) => {
    const matchesQuery = !query || Object.values(row).some((value) => String(value).toLowerCase().includes(query.toLowerCase()))
    const matchesStatus = status === 'all' || row.status === status
    return matchesQuery && matchesStatus
  }).slice(0, 40), [query, rows, status])
  const statuses = Array.from(new Set(rows.map((row) => String(row.status ?? '')))).filter(Boolean)

  if (section === 'dashboard') return <div className="flex flex-col gap-6"><div><p className="text-sm font-medium text-primary">Insurance operations · Officer scope</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Insurance review desk</h1><p className="mt-2 text-sm text-muted-foreground">Review applications, verify documents, manage active policies, and assess claims without mixing farmer or veterinary workflows.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Total applications" value={String(applications.length)} detail="Submitted and decided" icon={FileText} /><Metric label="Awaiting review" value={String(applications.filter((row) => row.status === 'Submitted' || row.status === 'In Review').length)} detail="Document queue" icon={ClipboardCheck} /><Metric label="Active policies" value={String(policies.filter((row) => row.status === 'Active').length)} detail="Current coverage" icon={BadgeCheck} /><Metric label="Claims requiring action" value={String(claims.filter((row) => row.status === 'Submitted' || row.status === 'In Review').length)} detail="Assessment queue" icon={Siren} /></div><div className="grid gap-4 lg:grid-cols-[1.3fr_.7fr]"><Card><CardHeader><CardTitle className="text-base">Officer workflow</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-3">{[['1', 'Review application', 'Confirm farmer, animal, and scope'], ['2', 'Verify documents', 'Record pending, verified, or rejected'], ['3', 'Record decision', 'Use an explicit status transition']].map(([step, title, detail]) => <div key={step} className="rounded-xl border border-border p-4"><div className="mb-3 grid size-8 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{step}</div><p className="font-medium">{title}</p><p className="mt-1 text-sm text-muted-foreground">{detail}</p></div>)}</CardContent></Card><Card><CardHeader><CardTitle className="text-base">Recent activity</CardTitle></CardHeader><CardContent className="space-y-4">{['APP-7001 submitted for review', 'CLM-77104 assessment updated', 'POL-33008 renewal window opened'].map((item) => <div key={item} className="flex gap-3 text-sm"><Activity className="mt-0.5 size-4 text-primary" /><span>{item}</span></div>)}</CardContent></Card></div></div>

  const title = section === 'applications' ? 'Insurance applications' : section === 'policies' ? 'Policy register' : section === 'claims' ? 'Claims assessment' : 'Insurance reports'
  return <div className="flex flex-col gap-6"><div><p className="text-sm font-medium text-primary">Insurance operations · Officer scope</p><h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1><p className="mt-2 text-sm text-muted-foreground">Search and filter the shared insurance register. Decisions require explicit backend workflow transitions.</p></div><Card className="overflow-hidden"><CardHeader className="gap-4 border-b border-border"><div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ID, farmer, animal, or policy..." className="pl-9" /></div><Select value={status} onValueChange={(value) => setStatus(value ?? 'all')}><SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="All statuses" /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{statuses.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div></CardHeader><CardContent className="p-0"><div className="overflow-x-auto"><Table className="min-w-[760px]"><TableHeader><TableRow>{(section === 'applications' ? ['Application ID', 'Applicant', 'Animal tag', 'Submitted', 'Status'] : section === 'policies' ? ['Policy no.', 'Farmer', 'Animal tag', 'Sum insured', 'Expiry', 'Status'] : ['Claim ID', 'Policy no.', 'Farmer', 'Animal', 'Claim amount', 'Filed on', 'Status']).map((header) => <TableHead key={header}>{header}</TableHead>)}</TableRow></TableHeader><TableBody>{filtered.map((row) => <TableRow key={String(row.id ?? row.policy)}>{Object.entries(row).filter(([key]) => ['id', 'policy', 'farmer', 'subject', 'animal', 'reference', 'amount', 'sum', 'premium', 'expiry', 'date', 'status'].includes(key)).slice(0, section === 'policies' ? 6 : 7).map(([key, value]) => <TableCell key={key}>{key === 'status' ? <Badge variant="outline" className={statusStyles[String(value)] ?? ''}>{String(value)}</Badge> : key === 'amount' || key === 'sum' || key === 'premium' ? `₹${Number(value).toLocaleString('en-IN')}` : String(value)}</TableCell>)}</TableRow>)}{filtered.length === 0 && <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">No records match the selected filters.</TableCell></TableRow>}</TableBody></Table></div></CardContent></Card></div>
}
