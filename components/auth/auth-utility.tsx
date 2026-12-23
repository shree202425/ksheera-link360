'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, MailCheck, UserPlus, XCircle } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { getAuthRole } from '@/lib/auth-config'
import { apiClient, ApiError } from '@/services/api/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function AuthUtility({ type, mode }: { type: string; mode: 'forgot' | 'register' }) {
  const role = getAuthRole(type)
  const [country, setCountry] = useState('+91')
  const [mobile, setMobile] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [farmerId, setFarmerId] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'details' | 'otp' | 'done'>('details')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const isRegister = mode === 'register'
  const destination = `${country}${mobile.replace(/\D/g, '')}`

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('')
    if (mobile.replace(/\D/g, '').length < 10) return setError('Enter a valid mobile number.')
    if (isRegister && (name.trim().length < 2 || password.length < 8)) return setError('Enter your full name and a password of at least 8 characters.')
    setLoading(true)
    try {
      if (isRegister) await apiClient.post('/auth/farmer/register/request-otp', { mobile_number: destination, full_name: name.trim(), password })
      else await apiClient.post('/auth/farmer/request-otp', { destination, purpose: 'farmer_recovery' })
      setStep('otp')
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'Unable to send OTP.') } finally { setLoading(false) }
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); if (!/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP.')
    setLoading(true)
    try {
      if (isRegister) {
        const result = await apiClient.post<{ data: { farmer_id: string } }>('/auth/farmer/register/verify-otp', { mobile_number: destination, code: otp })
        setFarmerId(result.data.farmer_id); setStep('done')
      } else { await apiClient.post('/auth/farmer/verify-otp', { destination, code: otp, purpose: 'farmer_recovery' }); setStep('done') }
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'Unable to verify OTP.') } finally { setLoading(false) }
  }

  return <main className="grid min-h-dvh place-items-center bg-secondary/40 px-5 py-8"><div className="fixed left-5 top-5"><Link href="/"><Logo /></Link></div><div className="fixed right-5 top-5"><ThemeToggle /></div><Card className="w-full max-w-md shadow-xl shadow-primary/5"><CardHeader className="gap-3"><div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">{isRegister ? <UserPlus /> : <MailCheck />}</div><CardTitle className="text-2xl">{step === 'done' ? 'Registration complete' : isRegister ? `Create your ${role.label.toLowerCase()} account` : `Recover ${role.label}`}</CardTitle><CardDescription>{step === 'done' ? 'Save your Farmer ID for password login.' : 'Verify your mobile number with a one-time password.'}</CardDescription></CardHeader><CardContent className="flex flex-col gap-5">{step === 'done' ? <><div className="rounded-xl bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="mr-2 inline size-5" />{isRegister ? <>Your Farmer ID is <strong>{farmerId}</strong>. Save it securely.</> : 'Your verification request is complete.'}</div><Button render={<Link href={`/login/${role.roleId}`}>Continue to login<ArrowRight data-icon="inline-end" /></Link>} nativeButton={false} /></> : step === 'details' ? <form className="flex flex-col gap-5" onSubmit={submit}><div className="flex gap-2"><select aria-label="Country code" value={country} onChange={(event) => setCountry(event.target.value)} className="h-10 w-24 rounded-md border border-input bg-background px-2 text-sm"><option value="+91">IN +91</option><option value="+1">US +1</option><option value="+44">UK +44</option></select><Input aria-label="Mobile number" value={mobile} onChange={(event) => setMobile(event.target.value)} placeholder="98765 43210" inputMode="tel" autoComplete="tel-national" /></div>{isRegister && <><div className="flex flex-col gap-2"><Label htmlFor="name">Full name</Label><Input id="name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></div><div className="flex flex-col gap-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" /></div></>}<Button type="submit" disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : <>Send OTP<ArrowRight data-icon="inline-end" /></>}</Button></form> : <form className="flex flex-col gap-5" onSubmit={verify}><Label htmlFor="otp">6-digit OTP</Label><Input id="otp" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={6} autoComplete="one-time-code" /><Button type="submit" disabled={loading}>{loading ? <Loader2 className="animate-spin" /> : <>Verify OTP<ArrowRight data-icon="inline-end" /></>}</Button></form>}{error && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"><XCircle className="mr-2 inline size-4" />{error}</div>}<Link href={`/login/${role.roleId}`} className="inline-flex items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="size-4" />Back to login</Link></CardContent></Card></main>
}
