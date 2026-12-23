'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, BarChart3, Building2, ChevronDown, ClipboardCheck, Eye, EyeOff, FileCheck2, Loader2, LockKeyhole, MapPin, ShieldCheck, Stethoscope, UserRound, XCircle } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { AdminRoleId, DemoCredentialView } from '@/lib/admin-roles'

type AdminRoleOption = { id: AdminRoleId; name: string; description: string; icon: typeof ShieldCheck }

const adminRoles: AdminRoleOption[] = [
  { id: 'super-admin', name: 'Super Admin', description: 'Full platform governance and oversight', icon: ShieldCheck },
  { id: 'state-admin', name: 'District Admin', description: 'District-level operations and intelligence', icon: MapPin },
  { id: 'society-admin', name: 'Dairy Society Admin', description: 'Society operations, farmers, and collection', icon: Building2 },
  { id: 'ai-doctor', name: 'Veterinary Doctor', description: 'Animal health and clinical workflows', icon: Stethoscope },
  { id: 'insurance-officer', name: 'Insurance Officer', description: 'Policies, claims, and livestock protection', icon: FileCheck2 },
]

const governancePoints = [
  { title: 'Role-based access and audit trails', icon: ClipboardCheck },
  { title: 'Live state and society intelligence', icon: BarChart3 },
  { title: 'Secure session-based authentication', icon: LockKeyhole },
]

export function AdminEntry({ demoAccounts = [], sessionExpired = false }: { demoAccounts?: DemoCredentialView[]; sessionExpired?: boolean }) {
  const router = useRouter()
  const initialDemo = demoAccounts.find((account) => account.roleId === 'super-admin')
  const [selectedId, setSelectedId] = useState<AdminRoleId>('super-admin')
  const [identifier, setIdentifier] = useState(initialDemo?.identifier ?? '')
  const [password, setPassword] = useState(initialDemo?.password ?? '')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const selectedRole = adminRoles.find((role) => role.id === selectedId) ?? adminRoles[0]
  const SelectedIcon = selectedRole.icon
  const demoForSelected = demoAccounts.find((account) => account.roleId === selectedId)
  const demoEnabled = demoAccounts.length > 0

  function selectRole(nextRole: AdminRoleId) {
    setSelectedId(nextRole)
    setError('')
    setShowPassword(false)
    const demo = demoAccounts.find((account) => account.roleId === nextRole)
    setIdentifier(demo?.identifier ?? '')
    setPassword(demo?.password ?? '')
  }

  function applyDemoAccount(account: DemoCredentialView) {
    selectRole(account.roleId)
    setIdentifier(account.identifier)
    setPassword(account.password)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!identifier.trim() || !password) {
      setError('Enter your administrator ID and password.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch('/api/auth/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: selectedId, identifier: identifier.trim(), password }),
      })
      const payload = await response.json().catch(() => null) as { ok?: boolean; redirect?: string; requiresOtp?: boolean; message?: string } | null
      if (!response.ok) {
        setError(payload?.message ?? 'Unable to sign in. Try again.')
        return
      }
      if (payload?.requiresOtp) {
        router.push(`/login/${selectedId}`)
        return
      }
      if (payload?.redirect) {
        router.replace(payload.redirect)
        router.refresh()
        return
      }
      setError('Sign-in completed without a redirect target. Try again.')
    } catch {
      setError('Unable to reach the sign-in service. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return <main className="min-h-dvh bg-secondary/40">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
      <Link href="/" aria-label="KsheeraLink 360 home"><Logo /></Link>
      <div className="flex items-center gap-3">
        <Badge variant="outline" className="hidden sm:inline-flex">{demoEnabled ? 'Demo environment' : 'Administrator access'}</Badge>
        <ThemeToggle />
      </div>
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
        <CardHeader className="gap-3 pt-6">
          <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole /></div>
          <CardTitle className="text-2xl">Sign in to Admin Console</CardTitle>
          <CardDescription>Select your administrator role and sign in. Your account is verified against the selected role before any dashboard opens.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="admin-role">Select your role</Label>
            <div className="relative">
              <SelectedIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
              <select id="admin-role" value={selectedId} onChange={(event) => selectRole(event.target.value as AdminRoleId)} className="h-11 w-full appearance-none rounded-xl border border-input bg-background px-10 pr-10 text-sm font-medium outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20">
                {adminRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-border/70 bg-secondary/45 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><SelectedIcon className="size-5" /></span>
            <div className="min-w-0"><p className="font-semibold">{selectedRole.name}</p><p className="mt-0.5 text-sm text-muted-foreground">{selectedRole.description}</p></div>
          </div>

          {sessionExpired && !error && <div role="status" className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" /><span><strong>Session expired.</strong> Sign in again to continue securely.</span></div>}
          {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"><XCircle className="mt-0.5 size-4 shrink-0" /><span>{error}</span></div>}

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="admin-identifier">User ID</Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="admin-identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder={selectedId === 'super-admin' ? 'admin@ksheeralink.gov.in' : 'name@ksheeralink.local'} className="pl-9" autoComplete="username" required />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="admin-password">Password</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="admin-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="pl-9 pr-10" autoComplete="current-password" required />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
              </div>
            </div>
            <Button type="submit" disabled={loading}>{loading ? <><Loader2 className="animate-spin" />Verifying credentials</> : <>Sign in securely<ArrowRight data-icon="inline-end" /></>}</Button>
          </form>

          {demoEnabled && demoForSelected && <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-primary">Demo-only credentials</p>
              <Badge variant="outline">Development and preview only</Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">These synthetic accounts are never enabled in production.</p>
            <dl className="mt-3 grid gap-2 text-xs">
              <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">User ID</dt><dd className="break-all font-mono">{demoForSelected.identifier}</dd></div>
              <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">Password</dt><dd className="font-mono">{demoForSelected.password}</dd></div>
            </dl>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => applyDemoAccount(demoForSelected)}>Use {demoForSelected.roleLabel} demo account</Button>
          </div>}

          {demoEnabled && <section aria-labelledby="all-demo-accounts" className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-secondary/35 p-4">
            <h2 id="all-demo-accounts" className="text-sm font-semibold">All demo administrator accounts</h2>
            <p className="text-xs text-muted-foreground">Development and preview only. Select a row to fill the sign-in form for that role.</p>
            <ul className="mt-1 flex flex-col divide-y divide-border/60">
              {demoAccounts.map((account) => <li key={account.roleId} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{account.roleLabel}</p>
                  <p className="break-all font-mono text-[11px] text-muted-foreground">{account.identifier} · {account.password}</p>
                </div>
                <Button type="button" variant={account.roleId === selectedId ? 'default' : 'outline'} size="sm" onClick={() => applyDemoAccount(account)}>Use</Button>
              </li>)}
            </ul>
          </section>}

          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" /><span>Protected access</span><span className="h-px flex-1 bg-border" /></div>
          <p className="text-center text-sm text-muted-foreground">New to KsheeraLink? <Link href="/login/super-admin/register" className="font-medium text-primary hover:underline">Create account</Link></p>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><ShieldCheck className="size-3.5" />Each account can only open the dashboard assigned to its role.</p>
        </CardContent>
      </Card>
    </div>
  </main>
}
