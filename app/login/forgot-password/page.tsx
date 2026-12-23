'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, MailCheck } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ForgotPasswordPage() { const [done, setDone] = useState(false); return <main className="grid min-h-dvh place-items-center bg-secondary/40 px-5 py-8"><div className="fixed left-5 top-5"><Link href="/"><Logo /></Link></div><div className="fixed right-5 top-5"><ThemeToggle /></div><Card className="w-full max-w-md shadow-xl shadow-primary/5"><CardHeader><div className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><MailCheck /></div><CardTitle className="text-2xl">{done ? 'Check your messages' : 'Recover your account'}</CardTitle><CardDescription>{done ? 'Your demo verification step is ready. Continue to the farmer login to preview the portal.' : 'We will send a secure verification code to your registered mobile number.'}</CardDescription></CardHeader><CardContent className="flex flex-col gap-5">{done ? <><div className="flex items-center gap-3 rounded-xl bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="size-5 shrink-0" />Demo request completed successfully.</div><Button render={<Link href="/login/farmer">Continue to login<ArrowRight data-icon="inline-end" /></Link>} nativeButton={false} /></> : <><div className="flex flex-col gap-2"><Label htmlFor="contact">Mobile number or email</Label><Input id="contact" placeholder="ramesh@example.com" /></div><Button onClick={() => setDone(true)}>Send recovery link<ArrowRight data-icon="inline-end" /></Button></>}<Button variant="ghost" render={<Link href="/login/farmer">Back to login</Link>} nativeButton={false} /></CardContent></Card></main> }
