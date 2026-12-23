'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function SocietyAdminRegisterPage() {
  const [submitted, setSubmitted] = useState(false)
  const [employeeId, setEmployeeId] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  function submit() { if (!employeeId.trim() || !email.trim()) { setError('Employee ID and official email are required.'); return }; setError(''); setSubmitted(true) }
  return <main className="grid min-h-dvh place-items-center bg-secondary/40 px-5 py-8"><div className="fixed left-5 top-5"><Link href="/login/super-admin"><Logo /></Link></div><div className="fixed right-5 top-5"><ThemeToggle /></div><Card className="w-full max-w-md shadow-xl shadow-primary/5"><CardContent className="pb-0 pt-5"><Link href="/login/society-admin" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"><ArrowLeft className="size-4" />Back</Link></CardContent><CardHeader className="gap-3 pt-5"><div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck /></div><CardTitle className="text-2xl">{submitted ? 'Request submitted' : 'Register as Dairy Society Admin'}</CardTitle><CardDescription>{submitted ? 'Your employment details are ready for administrator review.' : 'Complete your required employee details to request administrative access.'}</CardDescription></CardHeader><CardContent className="flex flex-col gap-5">{submitted ? <><div className="flex items-center gap-3 rounded-xl bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="size-5 shrink-0" />Your registration request was submitted successfully.</div><Button render={<Link href="/login/society-admin">Continue to sign in<ArrowRight data-icon="inline-end" /></Link>} nativeButton={false} /></> : <><div className="flex flex-col gap-2"><Label htmlFor="employment-id">Employee ID</Label><Input id="employment-id" value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} placeholder="Enter your official Employee ID" required /><p className="text-xs text-muted-foreground">Enter your official Employee ID</p></div><div className="flex flex-col gap-2"><Label htmlFor="admin-email">Official email</Label><Input id="admin-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@kmf.coop" required /></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="button" onClick={submit}>Submit registration<ArrowRight data-icon="inline-end" /></Button></>}</CardContent></Card></main>
}
