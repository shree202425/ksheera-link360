'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, BarChart3, Building2, ChevronDown, ClipboardCheck, FileCheck2, LockKeyhole, MapPin, ShieldCheck, Stethoscope, UsersRound } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import type { RoleId } from '@/types'

type AdminRole = { id: RoleId; name: string; description: string; icon: typeof ShieldCheck; iconClass: string; route: string }

const adminRoles: AdminRole[] = [
  { id: 'super-admin', name: 'Super Admin', description: 'Full platform governance and oversight', icon: ShieldCheck, iconClass: 'bg-primary/10 text-primary', route: '/login/super-admin/login' },
  { id: 'state-admin', name: 'District Admin', description: 'District-level operations and intelligence', icon: MapPin, iconClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-300', route: '/login/state-admin' },
  { id: 'society-admin', name: 'Dairy Society Admin', description: 'Society operations, farmers, and collection', icon: Building2, iconClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-300', route: '/login/society-admin' },
  { id: 'ai-doctor', name: 'Veterinary Doctor', description: 'Animal health and clinical workflows', icon: Stethoscope, iconClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300', route: '/login/ai-doctor' },
  { id: 'insurance-officer', name: 'Insurance Officer', description: 'Policies, claims, and livestock protection', icon: FileCheck2, iconClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-300', route: '/login/insurance-officer' },
]

const governancePoints = [
  { title: 'Role-based access and audit trails', icon: ClipboardCheck },
  { title: 'Live state and society intelligence', icon: BarChart3 },
  { title: 'Secure two-step authentication', icon: LockKeyhole },
]

export function AdminEntry() {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState<RoleId>('super-admin')
  const selectedRole = adminRoles.find((role) => role.id === selectedId) ?? adminRoles[0]
  const SelectedIcon = selectedRole.icon

  function continueToLogin() {
    router.push(selectedRole.route)
  }

  function enterDemoAccess() {
    router.push(selectedRole.route)
  }

  return <main className="min-h-dvh bg-secondary/40">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
      <Link href="/" aria-label="KsheeraLink 360 home"><Logo /></Link>
      <div className="flex items-center gap-3"><Badge variant="outline" className="hidden sm:inline-flex">Demo environment</Badge><ThemeToggle /></div>
    </header>

    <div className="mx-auto grid min-h-[calc(100dvh-5rem)] max-w-7xl items-center gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-20">
      <section className="hidden lg:block">
        <Badge className="mb-6 gap-2"><ShieldCheck className="size-3.5" />Trusted governance</Badge>
        <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight text-balance xl:text-6xl">KsheeraLink 360 Admin Access</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">A secure gateway for the people and systems responsible for India&apos;s digital dairy ecosystem.</p>
        <div className="mt-10 flex flex-col gap-5">
          {governancePoints.map(({ title, icon: Icon }) => <div key={title} className="flex items-center gap-4"><span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span><span className="font-medium">{title}</span></div>)}
        </div>
      </section>

      <Card className="mx-auto w-full max-w-lg rounded-3xl border-border/70 shadow-xl shadow-primary/5">
        <CardContent className="pb-0 pt-6"><Link href="/" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"><ArrowLeft className="size-4" />Back</Link></CardContent>
        <CardHeader className="gap-3 pt-6"><div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole /></div><CardTitle className="text-2xl">Sign in to Admin Console</CardTitle><CardDescription>Choose your role to continue to the secure administrative sign-in.</CardDescription></CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2"><Label htmlFor="admin-role">Select your role</Label><div className="relative"><SelectedIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary" /><select id="admin-role" value={selectedId} onChange={(event) => setSelectedId(event.target.value as RoleId)} className="h-11 w-full appearance-none rounded-xl border border-input bg-background px-10 pr-10 text-sm font-medium outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20">{adminRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /></div></div>
          <div className="flex items-center gap-4 rounded-2xl border border-border/70 bg-secondary/45 p-4"><span className={`grid size-11 shrink-0 place-items-center rounded-xl ${selectedRole.iconClass}`}><SelectedIcon className="size-5" /></span><div className="min-w-0"><p className="font-semibold">{selectedRole.name}</p><p className="mt-0.5 text-sm text-muted-foreground">{selectedRole.description}</p></div></div>
          <Button type="button" onClick={continueToLogin}>Continue securely<ArrowRight data-icon="inline-end" /></Button>
          <Button type="button" variant="outline" onClick={enterDemoAccess}>Enter demo access<ArrowRight data-icon="inline-end" /></Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /><span>Protected access</span><span className="h-px flex-1 bg-border" /></div>
          <p className="text-center text-sm text-muted-foreground">New to KsheeraLink? <Link href="/login/super-admin/login?register=true" className="font-medium text-primary hover:underline">Create account</Link></p>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><UsersRound className="size-3.5" />Access is verified against your assigned role and permissions.</p>
        </CardContent>
      </Card>
    </div>
  </main>
}
