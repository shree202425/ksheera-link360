'use client'

import { useState } from 'react'
import { CheckCircle2, LockKeyhole, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function FarmerPaymentDetails() {
  const [saved, setSaved] = useState(false)
  const [method, setMethod] = useState('upi')
  const [upi, setUpi] = useState('')
  const [account, setAccount] = useState('')
  const [confirm, setConfirm] = useState('')
  const [ifsc, setIfsc] = useState('')
  const validUpi = /^[\w.-]+@[\w.-]+$/.test(upi)
  const validBank = account.length >= 8 && account === confirm && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)
  const valid = method === 'upi' ? validUpi : validBank
  return <Card>
    <CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle>Payment details</CardTitle><CardDescription>Save a preferred payout destination. Saving details does not verify an account or transfer funds.</CardDescription></div><LockKeyhole className="size-5 text-muted-foreground" aria-label="Sensitive details protected" /></div></CardHeader>
    <CardContent><Tabs value={method} onValueChange={(value) => { setMethod(value); setSaved(false) }}><TabsList><TabsTrigger value="upi">UPI ID</TabsTrigger><TabsTrigger value="bank">Bank account</TabsTrigger></TabsList><TabsContent value="upi" className="mt-5 space-y-4"><div className="space-y-2"><Label htmlFor="farmer-upi">UPI ID</Label><Input id="farmer-upi" value={upi} onChange={(event) => { setUpi(event.target.value); setSaved(false) }} placeholder="name@bank" aria-invalid={upi.length > 0 && !validUpi} />{upi.length > 0 && !validUpi && <p className="text-xs text-destructive">Enter a valid UPI ID, for example name@bank.</p>}</div></TabsContent><TabsContent value="bank" className="mt-5 space-y-4"><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="farmer-account">Account number</Label><Input id="farmer-account" type="password" inputMode="numeric" value={account} onChange={(event) => { setAccount(event.target.value.replace(/\D/g, '')); setSaved(false) }} /></div><div className="space-y-2"><Label htmlFor="farmer-confirm">Confirm account number</Label><Input id="farmer-confirm" type="password" inputMode="numeric" value={confirm} onChange={(event) => { setConfirm(event.target.value.replace(/\D/g, '')); setSaved(false) }} /></div></div><div className="space-y-2"><Label htmlFor="farmer-ifsc">IFSC code</Label><Input id="farmer-ifsc" value={ifsc} onChange={(event) => { setIfsc(event.target.value.toUpperCase()); setSaved(false) }} placeholder="ABCD0123456" />{ifsc.length > 0 && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) && <p className="text-xs text-destructive">Enter a valid 11-character IFSC code.</p>}</div>{confirm && account !== confirm && <p className="text-xs text-destructive">Account numbers do not match.</p>}</TabsContent></Tabs><div className="mt-5 flex flex-wrap items-center gap-3"><Button disabled={!valid} onClick={() => setSaved(true)}><Save data-icon="inline-start" />Save payment details</Button>{saved && <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-4" />Saved in this demo session; backend persistence is not configured.</p>}</div></CardContent>
  </Card>
}
