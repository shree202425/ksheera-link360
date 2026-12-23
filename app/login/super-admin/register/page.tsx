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

export default function SuperAdminRegisterPage() {
  const [submitted, setSubmitted] = useState(false)

  return <main className="grid min-h-dvh place-items-center bg-secondary/40 px-5 py-8"><div className="fixed left-5 top-5"><Link href="/login/super-admin"><Logo /></Link></div><div className="fixed right-5 top-5"><ThemeToggle /></div><Card className="w-full max-w-md shadow-xl shadow-primary/5"><CardHeader><div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck /></div><CardTitle className="text-2xl">{submitted ? 'Request submitted' : 'Register as Super Admin'}</CardTitle><CardDescription>{submitted ? 'Your employment details are ready for administrator review. Continue to Super Admin sign in.' : 'Create an administrative access request with your verified employment details.'}</CardDescription></CardHeader><CardContent className="flex flex-col gap-5">{submitted ? <><div className="flex items-center gap-3 rounded-xl bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="size-5 shrink-0" />Your registration request was submitted successfully.</div><Button render={<Link href="/login/super-admin">Continue to sign in<ArrowRight data-icon="inline-end" /></Link>} nativeButton={false} /></> : <><div className="flex flex-col gap-2"><Label htmlFor="employment-id">Employment ID</Label><Input id="employment-id" placeholder="KMF-EMP-10284" /></div><div className="flex flex-col gap-2"><Label htmlFor="admin-email">Official email</Label><Input id="admin-email" type="email" placeholder="name@kmf.coop" /></div><Button onClick={() => setSubmitted(true)}>Submit registration<ArrowRight data-icon="inline-end" /></Button></>}<Button variant="ghost" render={<Link href="/login/super-admin"><ArrowLeft data-icon="inline-start" />Back to sign in</Link>} nativeButton={false} /></CardContent></Card></main>
}
