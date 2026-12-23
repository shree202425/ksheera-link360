'use client'

import { FormEvent, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, MapPin, RefreshCw, Smartphone, UserRound, XCircle } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ADMIN_ROLE_OPTIONS, getAuthRole, type LoginMethod } from '@/lib/auth-config'
import type { AdminRoleId, DemoCredentialView } from '@/lib/admin-roles'
import { apiClient, ApiError, clearAccessToken, isDemoTransportEnabled, setAccessToken, setDemoTransportEnabled } from '@/services/api/client'
import { setPortalSession } from '@/components/auth/sign-out-control'
import { DemoAccountsDropdown } from '@/components/auth/demo-accounts-dropdown'
import { useLanguage } from '@/components/providers/language-provider'

const APPLICATION_STATE = 'Karnataka'
const districtOptions = ['Bengaluru Rural', 'Mysuru', 'Mandya']
const talukOptions = ['Ramanagara', 'Maddur', 'Nanjangud']

function isValidIdentifier(value: string, method: LoginMethod) {
  if (!value.trim()) return false
  if (method === 'mobile') return value.replace(/\D/g, '').length >= 10
  if (method === 'farmer-id') return value.trim().length >= 4
  return value.trim().length >= 4
}

type AuthStep = 'login' | 'otp' | 'selection' | 'success'

export function AuthFlow({ type, initialStep = 'login', sessionExpired = false, demoAccounts = [] }: { type: string; initialStep?: AuthStep; sessionExpired?: boolean; demoAccounts?: DemoCredentialView[] }) {
  const role = getAuthRole(type)
  const roleId = role.roleId
  const isFarmer = roleId === 'farmer'
  const router = useRouter()
  const { translate } = useLanguage()
  const demoAccount = isFarmer ? undefined : demoAccounts.find((account) => account.roleId === roleId)
  const [method, setMethod] = useState<LoginMethod>(role.loginMethod)
  const [step, setStep] = useState<AuthStep>(initialStep)
  const [identifier, setIdentifier] = useState(demoAccount?.identifier ?? '')
  const [password, setPassword] = useState(demoAccount?.password ?? '')
  const [otp, setOtp] = useState('')
  const [demoOtpCode, setDemoOtpCode] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [location, setLocation] = useState(APPLICATION_STATE)
  const [district, setDistrict] = useState('')
  const [taluk, setTaluk] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [signingInRole, setSigningInRole] = useState<AdminRoleId | null>(null)
  const [demoMode, setDemoMode] = useState(false)
  const expired = sessionExpired
  const portalPath = `/portal/${roleId}`
  const displayMethod = useMemo(() => method === 'farmer-id' ? 'Farmer ID' : method === 'mobile' ? 'mobile number' : 'User ID', [method])

  function validateLogin() {
    if (!isValidIdentifier(identifier, method)) return `Enter a valid ${displayMethod}.`
    if (role.loginMethod === 'password' && password.length < 6) return 'Password must be at least 6 characters.'
    if (role.stateSelection && location !== APPLICATION_STATE) return 'KsheeraLink 360 is available only in Karnataka.'
    return ''
  }

  function fillDemoCredentials() {
    if (!demoAccount) return
    setIdentifier(demoAccount.identifier)
    setPassword(demoAccount.password)
    setError('')
  }

  async function submitAdminLogin(targetRoleId: AdminRoleId, nextIdentifier: string, nextPassword: string) {
    const response = await fetch('/api/auth/admin/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: targetRoleId, identifier: nextIdentifier.trim(), password: nextPassword }),
    })
    const payload = await response.json().catch(() => null) as { ok?: boolean; redirect?: string; requiresOtp?: boolean; message?: string } | null
    if (!response.ok) {
      setError(payload?.message ?? 'Unable to sign in. Try again.')
      return
    }
    if (payload?.requiresOtp) {
      if (targetRoleId === roleId) setStep(role.stateSelection ? 'selection' : 'otp')
      else router.push(`/login/${targetRoleId}`)
      return
    }
    if (payload?.redirect) {
      router.replace(payload.redirect)
      router.refresh()
      return
    }
    setError('Sign-in completed without a redirect target. Try again.')
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const validationError = validateLogin()
    if (validationError) { setError(validationError); return }
    setLoading(true)
    try {
      if (!isFarmer) {
        await submitAdminLogin(roleId as AdminRoleId, identifier, password)
        return
      }
      const result = await apiClient.post<{ data?: { demo_code?: string } }>('/auth/farmer/request-otp', { destination: identifier, purpose: 'farmer_login' })
      setDemoOtpCode(result.data?.demo_code ?? '')
      setStep('otp')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to sign in. Try again.')
    } finally { setLoading(false) }
  }

  async function handleDemoSignIn(account: DemoCredentialView) {
    setError('')
    setSigningInRole(account.roleId)
    try {
      await submitAdminLogin(account.roleId, account.identifier, account.password)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to sign in. Try again.')
    } finally { setSigningInRole(null) }
  }

  function handleDemoUse(account: DemoCredentialView) {
    if (account.roleId !== roleId) {
      router.push(`/login/${account.roleId}`)
      return
    }
    setIdentifier(account.identifier)
    setPassword(account.password)
    setError('')
  }

  async function handleDemoLogin() {
    if (!isFarmer) return
    setLoading(true)
    setError('')
    setDemoTransportEnabled(false)
    clearAccessToken()
    setPortalSession(roleId, { demo: true, previewDemo: true })
    setDemoMode(true)
    setStep('success')
    setLoading(false)
  }

  async function handleOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!/^\d{6}$/.test(otp)) { setError('Enter the 6-digit verification code.'); return }
    setLoading(true)
    setError('')
    try {
      if (!isFarmer) {
        const response = await fetch('/api/auth/admin/verify-otp', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: roleId, destination: identifier.trim(), code: otp }),
        })
        const payload = await response.json().catch(() => null) as { ok?: boolean; redirect?: string; message?: string } | null
        if (!response.ok) {
          setError(payload?.message ?? 'Unable to verify the code. Try again.')
          return
        }
        if (payload?.redirect) {
          router.replace(payload.redirect)
          router.refresh()
          return
        }
        setError('Verification completed without a redirect target. Try again.')
        return
      }
      const result = await apiClient.post<{ data?: { access_token?: string }; access_token?: string }>('/auth/farmer/verify-otp', { destination: identifier, code: otp })
      const token = result.data?.access_token ?? result.access_token
      if (token) setAccessToken(token)
      setPortalSession(roleId)
      setStep('success')
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to verify the code. Try again.')
    } finally { setLoading(false) }
  }

  async function handleResendOtp() {
    setLoading(true)
    setError('')
    setOtp('')
    try {
      if (isFarmer) {
        const result = await apiClient.post<{ data?: { demo_code?: string } }>('/auth/farmer/request-otp', { destination: identifier, purpose: 'farmer_login' })
        setDemoOtpCode(result.data?.demo_code ?? '')
      } else if (role.twoStep) {
        await apiClient.post('/auth/admin/request-otp', { destination: identifier, purpose: 'admin_login' })
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Unable to request another verification code.')
    } finally {
      setLoading(false)
    }
  }

  function handleSelection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!location || !district || !taluk) { setError('Complete the state, district, and taluk selection.'); return }
    setError('')
    setStep('otp')
  }

  return (
    <main className="min-h-dvh bg-secondary/40">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/"><Logo /></Link>
        <div className="flex items-center gap-3"><Badge variant="outline" className="hidden sm:inline-flex">{demoAccount ? 'Demo environment' : 'Secure access'}</Badge><ThemeToggle /></div>
      </header>
      <div className="mx-auto grid min-h-[calc(100dvh-5rem)] max-w-7xl items-center gap-12 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_0.86fr]">
        <section className="hidden lg:block">
          <Badge className="mb-5">{role.eyebrow}</Badge>
          <h1 className="max-w-xl text-5xl font-bold tracking-tight text-balance">{step === 'success' ? 'You are ready to continue.' : role.label}</h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">{translate(role.description)}</p>
          <div className="mt-8 flex flex-col gap-4">{role.features.map((feature) => <div key={feature} className="flex items-center gap-3 text-sm font-medium"><span className="grid size-7 place-items-center rounded-full bg-primary/10 text-primary"><CheckCircle2 className="size-4" /></span>{feature}</div>)}</div>
        </section>

        <Card className="mx-auto w-full max-w-md shadow-xl shadow-primary/5">
          <CardContent className="pb-0 pt-5">
            <Link href={step === 'login' ? '/' : `/login/${roleId}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              <ArrowLeft className="size-4" aria-hidden="true" />Back
            </Link>
          </CardContent>
          <CardHeader className="gap-3 pt-5">
            <div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">{step === 'otp' ? <KeyRound /> : step === 'selection' ? <MapPin /> : step === 'success' ? <CheckCircle2 /> : role.loginMethod === 'password' ? <LockKeyhole /> : <Smartphone />}</div>
            <CardTitle className="text-2xl">{step === 'login' ? `Sign in to ${role.label}` : step === 'otp' ? 'Verify your identity' : step === 'selection' ? 'Choose your access area' : 'Authentication successful'}</CardTitle>
            <CardDescription>{step === 'login' ? role.description : step === 'otp' ? `Enter the 6-digit code sent to your registered ${role.loginMethod === 'password' ? 'mobile number' : displayMethod}.` : step === 'selection' ? 'Select the administrative geography connected to your account.' : `Welcome back. Your ${role.label.toLowerCase()} demo is ready.`}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {!isFarmer && step === 'login' && <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-secondary/35 p-3">
              <Label htmlFor="admin-role">Select Admin Role</Label>
              <select
                id="admin-role"
                value={roleId}
                aria-label="Select Admin Role"
                onChange={(event) => {
                  const nextRole = event.target.value
                  if (nextRole) router.push(`/login/${nextRole}`)
                }}
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {ADMIN_ROLE_OPTIONS.map((option) => <option key={option.roleId} value={option.roleId}>{option.label}</option>)}
              </select>
              <p className="text-xs text-muted-foreground">Your selected role is verified on the server when you sign in.</p>
            </div>}
            {!isFarmer && step === 'login' && demoAccounts.length > 0 && <DemoAccountsDropdown accounts={demoAccounts} activeRoleId={roleId as AdminRoleId} signingInRole={signingInRole} onUse={handleDemoUse} onSignIn={(account) => void handleDemoSignIn(account)} />}
            {expired && step === 'login' && <div role="status" className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-warning-foreground"><RefreshCw className="mt-0.5 size-4 shrink-0" /><span><strong>Session expired.</strong> Sign in again to continue securely.</span></div>}
            {demoMode && <div role="status" className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/10 p-4 text-sm text-primary"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /><span><strong>Demo access enabled.</strong> {isDemoTransportEnabled() ? 'This temporary preview session uses synthetic records.' : 'This development-only sign-in uses the persisted demo farmer account. Records and payments are simulated; no SMS was sent.'}</span></div>}
            {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"><XCircle className="mt-0.5 size-4 shrink-0" />{error}</div>}

            {step === 'login' && <form className="flex flex-col gap-5" onSubmit={handleLogin} noValidate>
              {isFarmer && <div className="flex gap-2 rounded-lg bg-secondary p-1"><Button type="button" variant={method === 'mobile' ? 'default' : 'ghost'} className="flex-1" onClick={() => { setMethod('mobile'); setError('') }}>Mobile OTP</Button><Button type="button" variant={method === 'farmer-id' ? 'default' : 'ghost'} className="flex-1" onClick={() => { setMethod('farmer-id'); setError('') }}>Farmer ID</Button></div>}
              <div className="flex flex-col gap-2"><Label htmlFor="identifier">{method === 'farmer-id' ? 'Farmer ID' : role.identifierLabel}</Label><div className="relative"><UserRound className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder={method === 'farmer-id' ? 'KL-FAR-0419' : role.identifierPlaceholder} className="pl-9" autoComplete="username" /></div></div>
              {role.loginMethod === 'password' && <div className="flex flex-col gap-2"><div className="flex items-center justify-between"><Label htmlFor="password">{translate(role.passwordLabel ?? 'Password')}</Label>{role.forgotPassword && <Link href={`/login/${roleId}/forgot-password`} className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>}</div><div className="relative"><LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="pl-9 pr-10" autoComplete="current-password" /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>}
              {!isFarmer && <label className="flex items-center gap-2 text-sm text-muted-foreground"><Checkbox checked={rememberMe} onCheckedChange={(checked) => setRememberMe(checked === true)} />Remember me on this device</label>}
              <Button type="submit" disabled={loading}>{loading ? <><Loader2 className="animate-spin" />Checking credentials</> : <>Sign in securely<ArrowRight data-icon="inline-end" /></>}</Button>
              {demoAccount && <div className="rounded-xl border border-primary/25 bg-primary/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-primary">Demo-only credentials</p>
                  <Badge variant="outline">Development and preview only</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Not available in production. Signing in still verifies this account is assigned to the selected role.</p>
                <dl className="mt-3 grid gap-1 text-xs">
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">User ID</dt><dd className="break-all font-mono">{demoAccount.identifier}</dd></div>
                  <div className="flex items-baseline justify-between gap-3"><dt className="text-muted-foreground">Password</dt><dd className="font-mono">{demoAccount.password}</dd></div>
                </dl>
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={fillDemoCredentials}>Use {demoAccount.roleLabel} demo credentials</Button>
              </div>}
              {isFarmer && <div className="flex flex-col gap-2 border-t pt-4"><Button type="button" variant="outline" disabled={loading} onClick={() => void handleDemoLogin()}>{loading ? <><Loader2 className="animate-spin" />Starting demo session</> : <>Continue as demo farmer<ArrowRight data-icon="inline-end" /></>}</Button><p className="text-center text-xs text-muted-foreground">Development and preview only. Uses synthetic records; no SMS or real payment is sent.</p></div>}
            </form>}

            {step === 'selection' && <form className="flex flex-col gap-5" onSubmit={handleSelection}><div className="flex flex-col gap-2"><Label htmlFor="state">Application state</Label><select id="state" value={location} disabled className="h-10 rounded-lg border border-input bg-muted px-3 text-sm"><option value={APPLICATION_STATE}>{APPLICATION_STATE}, India</option></select><p className="text-xs text-muted-foreground">KsheeraLink 360 currently serves Karnataka only.</p></div><div className="flex flex-col gap-2"><Label htmlFor="district">District</Label><select id="district" value={district} onChange={(event) => setDistrict(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Select district</option>{districtOptions.map((item) => <option key={item}>{item}</option>)}</select></div><div className="flex flex-col gap-2"><Label htmlFor="taluk">Taluk</Label><select id="taluk" value={taluk} onChange={(event) => setTaluk(event.target.value)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="">Select taluk</option>{talukOptions.map((item) => <option key={item}>{item}</option>)}</select></div><Button type="submit">Continue to OTP<ArrowRight data-icon="inline-end" /></Button></form>}

            {step === 'otp' && <form className="flex flex-col gap-5" onSubmit={handleOtp}><div className="flex flex-col gap-2"><Label htmlFor="otp">One-time password</Label><Input id="otp" inputMode="numeric" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))} placeholder="Enter 6-digit code" className="text-center text-xl tracking-[0.45em]" autoComplete="one-time-code" /><p className="text-xs text-muted-foreground">Use the verification code sent to your registered contact.</p>{isFarmer && demoOtpCode && <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning-foreground">Development demo code: <strong>{demoOtpCode}</strong>. No SMS or email was sent.</p>}</div><Button type="submit" disabled={loading}>{loading ? <><Loader2 className="animate-spin" />Verifying code</> : <>Verify and continue<ArrowRight data-icon="inline-end" /></>}</Button><Button type="button" variant="ghost" onClick={handleResendOtp} disabled={loading}>{loading ? 'Requesting code…' : 'Resend code'}</Button></form>}

            {step === 'success' && <div className="flex flex-col gap-4"><div className="flex items-start gap-3 rounded-xl bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="mt-0.5 size-5 shrink-0" /><span><strong>Demo access ready.</strong> {isDemoTransportEnabled() ? 'This preview session uses synthetic records because the backend is unavailable. No SMS or real payment is sent.' : 'This development-only sign-in uses the persisted demo farmer account. Records and payments are simulated; no SMS was sent.'}</span></div><Button onClick={() => router.push(portalPath)}>Open {role.label}<ArrowRight data-icon="inline-end" /></Button><Button variant="outline" onClick={() => router.push(`${portalPath}?session=expired`)}>Preview session expired state</Button></div>}

            {step === 'login' && <><Separator /><div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">{role.register ? <span>New to KsheeraLink? <Link href={`/login/${roleId}/register`} className="font-medium text-primary hover:underline">Create account</Link></span> : <span>Need access help?</span>}</div></>}

          </CardContent>
        </Card>
      </div>

    </main>
  )
}
