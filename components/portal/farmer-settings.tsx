'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { BadgeCheck, Bell, CircleHelp, CreditCard, Globe2, LockKeyhole, Save, ShieldCheck, SlidersHorizontal, UserRound } from 'lucide-react'
import { useLanguage, type LanguageCode } from '@/components/providers/language-provider'
import { SignOutControl } from '@/components/auth/sign-out-control'
import { apiClient } from '@/services/api/client'
import type { FarmerSettings, FarmerWorkspace } from '@/services/api/farmer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet, FieldTitle } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { ErrorNotice, SectionHeading, getErrorMessage } from '@/components/portal/farmer-workspace-shared'

export type FarmerSettingsViewProps = { title: string; workspace: FarmerWorkspace; refresh: () => Promise<unknown> }

type SettingsPatch = {
  notification_preferences?: Record<string, boolean>
  ui_preferences?: Partial<FarmerSettings['ui_preferences']>
  livestock_preferences?: Record<string, boolean>
  bank_details?: { bank_name: string; account_holder: string; account_last4: string; ifsc: string }
}

const notificationLabels: Record<string, string> = {
  milk_collection: 'Milk collection updates', payments: 'Payment updates', veterinary: 'Veterinary requests',
  livestock_health: 'Livestock health reminders', orders: 'Product orders', coupons: 'Coupon updates', news: 'Dairy news', schemes: 'Government scheme examples',
}
const livestockLabels: Record<string, string> = {
  vaccination_reminders: 'Vaccination reminders', appointment_reminders: 'Appointment reminders', pregnancy_reminders: 'Pregnancy reminders',
  calving_reminders: 'Calving reminders', insurance_reminders: 'Insurance reminders',
}
const languageLabels: Record<LanguageCode, string> = { en: 'English', kn: 'ಕನ್ನಡ — Kannada' }

export function FarmerSettingsView({ title, workspace, refresh }: FarmerSettingsViewProps) {
  const { theme, setTheme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const [settings, setSettings] = useState(workspace.settings)
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [fullName, setFullName] = useState(workspace.profile.full_name)
  const [email, setEmail] = useState(workspace.profile.email ?? '')
  const [address, setAddress] = useState(workspace.profile.address ?? '')
  const [village, setVillage] = useState(workspace.profile.village ?? '')
  const [taluk, setTaluk] = useState(workspace.profile.taluk ?? '')
  const [district, setDistrict] = useState(workspace.profile.district ?? '')
  const [bankName, setBankName] = useState(workspace.settings.bank_details.bank_name)
  const [accountHolder, setAccountHolder] = useState(workspace.settings.bank_details.account_holder)
  const [accountLast4, setAccountLast4] = useState(workspace.settings.bank_details.account_last4)
  const [ifsc, setIfsc] = useState(workspace.settings.bank_details.ifsc)

  useEffect(() => {
    setSettings(workspace.settings)
    setFullName(workspace.profile.full_name)
    setEmail(workspace.profile.email ?? '')
    setAddress(workspace.profile.address ?? '')
    setVillage(workspace.profile.village ?? '')
    setTaluk(workspace.profile.taluk ?? '')
    setDistrict(workspace.profile.district ?? '')
    setBankName(workspace.settings.bank_details.bank_name)
    setAccountHolder(workspace.settings.bank_details.account_holder)
    setAccountLast4(workspace.settings.bank_details.account_last4)
    setIfsc(workspace.settings.bank_details.ifsc)
  }, [workspace.profile, workspace.settings])

  async function persist(patch: SettingsPatch, successMessage: string) {
    const previous = settings
    setActionError('')
    setSettings((current) => ({
      ...current,
      ...(patch.notification_preferences ? { notification_preferences: { ...current.notification_preferences, ...patch.notification_preferences } } : {}),
      ...(patch.ui_preferences ? { ui_preferences: { ...current.ui_preferences, ...patch.ui_preferences } } : {}),
      ...(patch.livestock_preferences ? { livestock_preferences: { ...current.livestock_preferences, ...patch.livestock_preferences } } : {}),
      ...(patch.bank_details ? { bank_details: { ...current.bank_details, ...patch.bank_details, verification_status: 'not_verified', change_request_status: 'pending_review', demo_account: true } } : {}),
    }))
    setSaving(true)
    try {
      await apiClient.put('/farmers/me/settings', patch)
      await refresh()
      toast.success(successMessage)
    } catch (error) {
      setSettings(previous)
      const message = getErrorMessage(error, 'Unable to save your preference.')
      setActionError(message)
      toast.error(message)
    } finally { setSaving(false) }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setActionError('')
    setSaving(true)
    try {
      await apiClient.put('/farmers/me', { full_name: fullName.trim(), email: email.trim() || null, address: address.trim() || null, village: village.trim() || null, taluk: taluk.trim() || null, district: district.trim() || null })
      await refresh()
      toast.success('Farmer profile saved.')
    } catch (error) {
      const message = getErrorMessage(error, 'Unable to save your profile.')
      setActionError(message)
      toast.error(message)
    } finally { setSaving(false) }
  }

  async function saveBankDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await persist({ bank_details: { bank_name: bankName.trim(), account_holder: accountHolder.trim(), account_last4: accountLast4, ifsc: ifsc.trim().toUpperCase() } }, 'Bank detail change request saved for review. It is not verified.')
  }

  function updateTheme(nextTheme: 'light' | 'dark' | 'system') {
    setTheme(nextTheme)
    setSettings((current) => ({ ...current, ui_preferences: { ...current.ui_preferences, theme: nextTheme } }))
  }

  function updateLanguage(nextLanguage: LanguageCode) {
    setLanguage(nextLanguage)
    setSettings((current) => ({ ...current, ui_preferences: { ...current.ui_preferences, language: nextLanguage } }))
  }

  const bankValid = bankName.trim().length >= 2 && accountHolder.trim().length >= 2 && /^\d{4}$/.test(accountLast4) && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase())

  return <div className="flex flex-col gap-5"><SectionHeading title={title} description="Manage the farmer profile and supported preferences. Sensitive bank numbers, verification events, and session activity are not collected or fabricated." />
    {actionError && <ErrorNotice message={actionError} />}
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><UserRound aria-hidden="true" />My profile</CardTitle><CardDescription>Profile details are shared across the Farmer Portal and sidebar account area.</CardDescription></CardHeader><CardContent><form onSubmit={saveProfile} className="flex flex-col gap-4"><FieldGroup className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="profile-farmer-id">Farmer ID</FieldLabel><Input id="profile-farmer-id" value={workspace.profile.farmer_id} readOnly /></Field><Field><FieldLabel htmlFor="profile-mobile">Mobile number</FieldLabel><Input id="profile-mobile" value={workspace.profile.mobile_number} readOnly /><FieldDescription>Mobile updates are not available for this account.</FieldDescription></Field><Field><FieldLabel htmlFor="profile-name">Name</FieldLabel><Input id="profile-name" minLength={2} maxLength={160} required value={fullName} onChange={(event) => setFullName(event.target.value)} /></Field><Field><FieldLabel htmlFor="profile-email">Email</FieldLabel><Input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Optional email" /></Field><Field><FieldLabel htmlFor="profile-address">Address</FieldLabel><Input id="profile-address" maxLength={500} value={address} onChange={(event) => setAddress(event.target.value)} /></Field><Field><FieldLabel htmlFor="profile-village">Village</FieldLabel><Input id="profile-village" maxLength={160} value={village} onChange={(event) => setVillage(event.target.value)} /></Field><Field><FieldLabel htmlFor="profile-taluk">Taluk</FieldLabel><Input id="profile-taluk" maxLength={160} value={taluk} onChange={(event) => setTaluk(event.target.value)} /></Field><Field><FieldLabel htmlFor="profile-district">District</FieldLabel><Input id="profile-district" maxLength={160} value={district} onChange={(event) => setDistrict(event.target.value)} /></Field><Field><FieldLabel htmlFor="profile-society">Dairy society</FieldLabel><Input id="profile-society" value={workspace.profile.society} readOnly /></Field></FieldGroup><Button type="submit" disabled={saving}><Save data-icon="inline-start" />Save profile</Button></form></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><LockKeyhole aria-hidden="true" />Account security</CardTitle><CardDescription>Security information reflects available backend behavior; unsupported audit data is not fabricated.</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-3"><div className="rounded-lg border p-4"><p className="font-medium">Sign-in method</p><p className="mt-1 text-sm text-muted-foreground">Mobile OTP</p></div><div className="rounded-lg border p-4"><p className="font-medium">Password management</p><p className="mt-1 text-sm text-muted-foreground">Unavailable for OTP-only farmer accounts.</p></div><div className="rounded-lg border p-4"><p className="font-medium">Active sessions / login history</p><p className="mt-1 text-sm text-muted-foreground">Not exposed by the configured backend.</p></div></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Bell aria-hidden="true" />Notification settings</CardTitle><CardDescription>Preferences are persisted and applied when the backend creates in-app notices. No external delivery channel is enabled.</CardDescription></CardHeader><CardContent><FieldSet><FieldLegend>Categories</FieldLegend>{Object.entries(notificationLabels).map(([key, label]) => <Field key={key} orientation="horizontal"><FieldContent><FieldTitle>{label}</FieldTitle><FieldDescription>Allow related in-app updates in the notification centre.</FieldDescription></FieldContent><Switch id={`notify-${key}`} aria-label={label} checked={settings.notification_preferences[key] ?? true} disabled={saving} onCheckedChange={(checked) => void persist({ notification_preferences: { [key]: checked } }, `${label} preference saved.`)} /></Field>)}</FieldSet></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Globe2 aria-hidden="true" />Language and regional preferences</CardTitle><CardDescription>Supported languages are available in the existing localization selector. Most product copy remains English.</CardDescription></CardHeader><CardContent className="max-w-md"><Field><FieldLabel htmlFor="settings-language">Language</FieldLabel><select id="settings-language" value={language} onChange={(event) => updateLanguage(event.target.value as LanguageCode)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">{Object.entries(languageLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></Field></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><SlidersHorizontal aria-hidden="true" />Appearance and accessibility</CardTitle><CardDescription>Theme, font size, and contrast are saved to your profile and applied to Farmer Portal content.</CardDescription></CardHeader><CardContent><FieldGroup className="grid gap-4 sm:grid-cols-3"><Field><FieldLabel htmlFor="settings-theme">Theme</FieldLabel><select id="settings-theme" value={theme === 'light' || theme === 'dark' ? theme : 'system'} onChange={(event) => updateTheme(event.target.value as 'light' | 'dark' | 'system')} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></Field><Field><FieldLabel htmlFor="settings-font-size">Font size</FieldLabel><select id="settings-font-size" value={settings.ui_preferences.font_size} disabled={saving} onChange={(event) => void persist({ ui_preferences: { font_size: event.target.value as FarmerSettings['ui_preferences']['font_size'] } }, 'Font size preference saved.')} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="small">Small</option><option value="normal">Normal</option><option value="large">Large</option></select></Field><Field><FieldLabel htmlFor="settings-contrast">Contrast</FieldLabel><select id="settings-contrast" value={settings.ui_preferences.contrast} disabled={saving} onChange={(event) => void persist({ ui_preferences: { contrast: event.target.value as FarmerSettings['ui_preferences']['contrast'] } }, 'Contrast preference saved.')} className="h-10 rounded-lg border border-input bg-background px-3 text-sm"><option value="standard">Standard</option><option value="high">High</option></select></Field></FieldGroup></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><CreditCard aria-hidden="true" />Bank account and payment preferences</CardTitle><CardDescription>Only a synthetic account label, last four digits, and IFSC are saved. Full account numbers and real payment credentials are never requested.</CardDescription></CardHeader><CardContent className="flex flex-col gap-4"><div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{settings.bank_details.verification_status.replaceAll('_', ' ')}</Badge><Badge variant="outline">Change request: {settings.bank_details.change_request_status.replaceAll('_', ' ')}</Badge></div><form onSubmit={saveBankDetails} className="flex flex-col gap-4"><FieldGroup className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="bank-name">Bank name</FieldLabel><Input id="bank-name" minLength={2} maxLength={120} required value={bankName} onChange={(event) => setBankName(event.target.value)} /></Field><Field><FieldLabel htmlFor="bank-holder">Account holder</FieldLabel><Input id="bank-holder" minLength={2} maxLength={120} required value={accountHolder} onChange={(event) => setAccountHolder(event.target.value)} /></Field><Field><FieldLabel htmlFor="bank-last4">Account last four digits</FieldLabel><Input id="bank-last4" inputMode="numeric" pattern="\d{4}" maxLength={4} required value={accountLast4} onChange={(event) => setAccountLast4(event.target.value.replace(/\D/g, '').slice(0, 4))} /></Field><Field><FieldLabel htmlFor="bank-ifsc">IFSC code</FieldLabel><Input id="bank-ifsc" maxLength={11} required value={ifsc} onChange={(event) => setIfsc(event.target.value.toUpperCase())} placeholder="ABCD0123456" /></Field></FieldGroup><Button type="submit" disabled={saving || !bankValid}><Save data-icon="inline-start" />Submit change request</Button></form><p className="text-xs text-muted-foreground">The backend marks submitted details as not verified and pending review; no bank transfer or verification is performed.</p></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><BadgeCheck aria-hidden="true" />Livestock and veterinary preferences</CardTitle><CardDescription>Saved reminders control whether related in-app notifications are created.</CardDescription></CardHeader><CardContent><FieldSet><FieldLegend>Reminders</FieldLegend>{Object.entries(livestockLabels).map(([key, label]) => <Field key={key} orientation="horizontal"><FieldContent><FieldTitle>{label}</FieldTitle><FieldDescription>Use this preference for relevant demo notifications.</FieldDescription></FieldContent><Switch id={`livestock-${key}`} aria-label={label} checked={settings.livestock_preferences[key] ?? true} disabled={saving} onCheckedChange={(checked) => void persist({ livestock_preferences: { [key]: checked } }, `${label} preference saved.`)} /></Field>)}</FieldSet></CardContent></Card>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck aria-hidden="true" />Privacy and data management</CardTitle><CardDescription>Privacy documents are project drafts and require final legal review before production use.</CardDescription></CardHeader><CardContent className="flex flex-wrap gap-3"><Button variant="outline" render={<Link href="/privacy" />} nativeButton={false}>Privacy policy draft</Button><Button variant="outline" render={<Link href="/terms" />} nativeButton={false}>Terms draft</Button><Button variant="outline" render={<Link href="/portal/farmer/support" />} nativeButton={false}>Request correction or data support</Button></CardContent></Card>
    <Card><CardHeader><CardTitle>Dairy society information</CardTitle><CardDescription>Registered cooperative and collection centre details.</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><div><p className="text-xs text-muted-foreground">Society</p><p className="font-medium">{workspace.profile.society}</p></div><div><p className="text-xs text-muted-foreground">Society ID</p><p className="font-medium">{workspace.profile.society_id ?? 'Not supplied'}</p></div><div><p className="text-xs text-muted-foreground">Collection centre</p><p className="font-medium">{workspace.profile.collection_center}</p></div><div><p className="text-xs text-muted-foreground">Collection timings</p><p className="font-medium">Demo shifts: morning and evening</p></div><p className="text-xs text-muted-foreground sm:col-span-2">Live society contact details are not configured.</p></CardContent></Card>
    <Card><CardHeader><CardTitle>Help and support</CardTitle><CardDescription>Open the farmer Help Center for guidance or a persisted support ticket.</CardDescription></CardHeader><CardContent><Button variant="outline" render={<Link href="/portal/farmer/support" />} nativeButton={false}><CircleHelp data-icon="inline-start" />Open Help Center</Button></CardContent></Card>
    <Card><CardHeader><CardTitle>About KsheeraLink 360</CardTitle><CardDescription>Version information from the backend configuration.</CardDescription></CardHeader><CardContent className="flex items-center justify-between gap-3"><div><p className="font-medium">KsheeraLink 360 Farmer Portal</p><p className="text-sm text-muted-foreground">Application version {workspace.app_version}</p></div></CardContent></Card>
    <Card><CardHeader><CardTitle>Logout</CardTitle><CardDescription>Uses the shared sign-out flow and requests server session revocation.</CardDescription></CardHeader><CardContent><SignOutControl className="w-fit text-foreground hover:bg-muted hover:text-foreground" /></CardContent></Card>
  </div>
}
