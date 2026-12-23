'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bell, ChevronRight, Globe2, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { getRole } from '@/lib/portal-config'
import type { RoleId } from '@/types'
import { AssistantWidget } from '@/components/assistant/assistant-widget'
import { SignOutControl, clearPortalSession, setPortalSession } from '@/components/auth/sign-out-control'
import { ApiError, apiClient, getAccessToken, setAccessToken, setDemoTransportEnabled } from '@/services/api/client'
import { useRouter } from 'next/navigation'
import { LANGUAGES, useLanguage, type LanguageCode } from '@/components/providers/language-provider'
import useSWR from 'swr'
import { farmerWorkspaceKey, fetchFarmerWorkspace } from '@/services/api/farmer'

const NAV_TRANSLATION_KEYS: Record<string, string> = {
  dashboard: 'dashboard', 'reports-analytics': 'reports', 'farmer-directory': 'farmerDirectory', 'farmer-registration': 'farmerRegistration', 'dairy-staff-management': 'staffManagement', 'daily-milk-collection': 'milkCollection', 'milk-quality-records': 'milkQuality', 'digital-receipts': 'digitalReceipts', payments: 'payments', notifications: 'notifications', settings: 'settings',
}

export function PortalShell({ roleId, children }: { roleId: RoleId; children: React.ReactNode }) {
  const role = getRole(roleId)!
  const pathname = usePathname()
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const compactSidebar = collapsed && !mobileOpen

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(`ksheeralink-sidebar-${roleId}`)
      if (saved === 'collapsed') setCollapsed(true)
    } catch {
      // Sidebar state remains session-only when storage is unavailable.
    }
  }, [roleId])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen])

  const toggleSidebar = () => {
    setCollapsed((current) => {
      const next = !current
      try {
        window.localStorage.setItem(`ksheeralink-sidebar-${roleId}`, next ? 'collapsed' : 'expanded')
      } catch {
        // The toggle still works when storage is unavailable.
      }
      return next
    })
  }
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({ Dashboard: true })
  const { language, setLanguage, t, translate } = useLanguage()
  const roleNameKey = ({ 'super-admin': 'superAdmin', 'society-admin': 'societyAdmin', 'state-admin': 'stateAdmin', 'ai-doctor': 'veterinaryDoctor', 'insurance-officer': 'insuranceOfficer', farmer: 'farmer' } as Record<string, string>)[roleId] ?? 'dashboard'
  const isFarmer = roleId === 'farmer'
  const [farmerAuthenticated, setFarmerAuthenticated] = useState(!isFarmer)
  const [farmerAuthError, setFarmerAuthError] = useState<string | null>(null)
  const [verificationAttempt, setVerificationAttempt] = useState(0)
  const [farmerName, setFarmerName] = useState('Venkatesh')
  const [farmerId, setFarmerId] = useState('KL-FAR-0419')
  const appliedFarmerPreferences = useRef<string | null>(null)
  const { data: farmerWorkspace } = useSWR(isFarmer && farmerAuthenticated ? farmerWorkspaceKey : null, fetchFarmerWorkspace)
  const { data: adminSessionPayload } = useSWR<{ authenticated: boolean; session?: { name: string; scope: string; roleLabel: string; demo: boolean } }>(!isFarmer ? '/api/auth/session' : null, (url: string) => fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then((response) => response.json()))
  const adminName = adminSessionPayload?.session?.name ?? role.name
  const adminScope = adminSessionPayload?.session?.scope ?? role.audience
  const adminInitials = adminName.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'AD'

  useEffect(() => {
    if (!isFarmer) return
    const storedSession = window.sessionStorage.getItem('ksheeralink-session')
    const cookieSession = document.cookie.split('; ').find((cookie) => cookie.startsWith('ksheeralink-session='))?.split('=').slice(1).join('=')
    const rawSession = storedSession ?? (cookieSession ? decodeURIComponent(cookieSession) : null)
    let sessionRole: string | undefined
    let localDemoSession = false
    try {
      const parsed = rawSession ? JSON.parse(rawSession) as { roleId?: string; demo?: boolean } : null
      sessionRole = parsed?.roleId
      localDemoSession = parsed?.demo === true && !getAccessToken()
    } catch {
      sessionRole = undefined
    }
    if (sessionRole && sessionRole !== 'farmer') {
      clearPortalSession()
      router.replace('/login/farmer?session=expired')
      return
    }
    setFarmerAuthError(null)
    if (localDemoSession) {
      setDemoTransportEnabled(false)
      setFarmerAuthenticated(true)
      setFarmerName('Venkatesh')
      setFarmerId('KL-FAR-0419')
      return
    }

    let cancelled = false
    async function verifyFarmerSession() {
      try {
        let token = getAccessToken()
        if (!token) {
          const refreshed = await apiClient.post<{ data?: { access_token?: string }; access_token?: string }>('/auth/refresh', {})
          token = refreshed.data?.access_token ?? refreshed.access_token
          if (token) setAccessToken(token)
        }
        if (!token) throw new ApiError('Refresh session did not return an access token.', 'UNAUTHORIZED', 401)
        const response = await apiClient.get<{ data?: { role?: string; full_name?: string; identifier?: string }; role?: string; full_name?: string; identifier?: string }>('/auth/me')
        const currentUser = response.data ?? response
        if (cancelled) return
        if (currentUser.role !== 'farmer') {
          clearPortalSession()
          router.replace('/login/farmer?session=expired')
          return
        }
        setPortalSession(roleId)
        setFarmerName(currentUser.full_name || 'Farmer')
        setFarmerId(currentUser.identifier || '')
        setFarmerAuthenticated(true)
      } catch (cause) {
        if (cancelled) return
        if (cause instanceof ApiError && cause.code === 'UNAUTHORIZED') {
          clearPortalSession()
          router.replace('/login/farmer?session=expired')
          return
        }
        setFarmerAuthError(cause instanceof Error ? cause.message : 'Unable to verify your farmer session.')
      }
    }

    void verifyFarmerSession()
    return () => { cancelled = true }
  }, [isFarmer, roleId, router, verificationAttempt])

  useEffect(() => {
    const profile = farmerWorkspace?.profile
    if (!isFarmer || !profile || appliedFarmerPreferences.current === profile.id) return
    appliedFarmerPreferences.current = profile.id
    setFarmerName(profile.full_name || 'Farmer')
    setFarmerId(profile.farmer_id || '')
  }, [farmerWorkspace, isFarmer])

  const changeLanguage = (nextLanguage: LanguageCode) => setLanguage(nextLanguage)

  useEffect(() => {
    if (!isFarmer) return
    const activeSection = role.sections.find((section) => section.items.some((item) => pathname === `/portal/${roleId}/${item.slug}` || (item.slug === 'dashboard' && pathname === `/portal/${roleId}`)))?.title
    if (activeSection) setExpandedSections((current) => ({ ...current, [activeSection]: true }))
  }, [isFarmer, pathname, role.sections, roleId])

  const toggleSection = (title: string) => setExpandedSections((current) => ({ ...current, [title]: !current[title] }))

  return (
    <div className="flex min-h-dvh bg-background">
      {mobileOpen && <button type="button" className="fixed inset-0 z-30 bg-foreground/30 lg:hidden" aria-label={t('closeNavigation')} onClick={() => setMobileOpen(false)} />}
      <aside id="portal-sidebar" aria-label="Portal navigation" className={`fixed inset-y-0 left-0 z-40 flex max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground transition-all duration-200 lg:sticky lg:top-0 lg:h-dvh lg:max-w-none lg:shrink-0 ${compactSidebar ? 'w-[72px]' : 'w-64'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} ${isFarmer ? 'print:hidden' : ''}`}>
        <div className={compactSidebar ? 'flex flex-col items-center gap-2 px-2 py-3' : 'flex items-center justify-between gap-2 px-4 py-3'}>
          <Logo priority className={compactSidebar ? 'h-10 sm:h-10' : 'h-16 lg:h-20'} />
          <Button variant="ghost" size="icon" className="shrink-0 text-sidebar-foreground hover:bg-sidebar-accent lg:hidden" aria-label={t('closeNavigation')} onClick={() => setMobileOpen(false)}><X /></Button>
        </div>
        <Separator className="bg-sidebar-border" />
        <div className={`flex items-center ${isFarmer && compactSidebar ? 'gap-1 px-1' : 'gap-3 px-4'} py-4`}>
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground"><role.icon className="size-5" /></div>
          {!compactSidebar && <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{t(roleNameKey)}</p><p className="truncate text-xs text-sidebar-foreground/60">{role.audience}</p></div>}
          {isFarmer && <Button variant="ghost" size="icon" className={`hidden shrink-0 text-sidebar-foreground hover:bg-sidebar-accent lg:inline-flex ${compactSidebar ? 'size-6' : 'size-8'}`} aria-label={collapsed ? t('expandSidebar') : t('collapseSidebar')} title={collapsed ? t('expandSidebar') : t('collapseSidebar')} onClick={toggleSidebar}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button>}
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {role.sections.map((section) => {
            const isExpanded = !isFarmer || expandedSections[section.title] !== false
            const sectionActive = section.items.some((item) => pathname === `/portal/${roleId}/${item.slug}` || (item.slug === 'dashboard' && pathname === `/portal/${roleId}`))
            return <div key={section.title} className="mb-4">
              {!compactSidebar && (isFarmer && section.items.length > 1 ? <button type="button" onClick={() => toggleSection(section.title)} aria-expanded={isExpanded} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[10px] font-bold uppercase tracking-[0.15em] transition-colors hover:bg-sidebar-accent ${sectionActive ? 'text-sidebar-foreground' : 'text-sidebar-foreground/55'}`}><span>{translate(section.title)}</span><ChevronRight className={`size-3.5 transition-transform ${isExpanded ? 'rotate-90' : ''}`} /></button> : <p className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] ${sectionActive ? 'text-sidebar-foreground' : 'text-sidebar-foreground/45'}`}>{section.title}</p>)}
              {(isExpanded || compactSidebar || mobileOpen) && <div className="flex flex-col gap-1">
                {section.items.map((item) => {
                  const href = `/portal/${roleId}/${item.slug}`
                  const active = pathname === href || (item.slug === 'dashboard' && pathname === `/portal/${roleId}`)
                  return <Link key={item.slug} href={href} title={compactSidebar ? translate(item.label) : undefined} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${compactSidebar ? 'justify-center' : ''} ${active ? 'bg-sidebar-primary font-semibold text-sidebar-primary-foreground' : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground'}`}><item.icon className="size-[18px] shrink-0" />{!compactSidebar && <><span className="min-w-0 flex-1 truncate">{translate(item.label) || t(NAV_TRANSLATION_KEYS[item.slug] ?? item.label)}</span>{item.badge && <Badge variant="secondary" className="h-5 px-1.5 text-[9px]">{item.badge}</Badge>}</>}</Link>
                })}
              </div>}
            </div>
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className={`flex items-center gap-3 rounded-lg bg-sidebar-accent/70 p-2.5 ${compactSidebar ? 'justify-center' : ''}`}>
            <Avatar className="size-8"><AvatarFallback className="bg-accent text-accent-foreground text-xs">{isFarmer ? farmerName.split(' ').map((part) => part[0]).join('').slice(0, 2) : adminInitials}</AvatarFallback></Avatar>
            {!compactSidebar && <div className="min-w-0"><p className="truncate text-xs font-semibold">{isFarmer ? farmerName : adminName}</p><p className="truncate text-[10px] text-sidebar-foreground/55">{isFarmer ? farmerId : adminScope}</p></div>}
          </div>
          <SignOutControl collapsed={compactSidebar} className="mt-2" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className={`sticky top-0 z-20 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-border bg-background/90 px-3 backdrop-blur sm:h-16 sm:gap-4 sm:px-6 ${isFarmer ? 'print:hidden' : ''}`}>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3"><Button variant="outline" size="icon" className="shrink-0 lg:hidden" aria-label={t('openNavigation')} aria-controls="portal-sidebar" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu /></Button>{!isFarmer && <div className="hidden items-center gap-2 text-sm text-muted-foreground sm:flex"><Globe2 className="size-4" /> {adminScope}</div>}<div className="relative hidden md:block"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder={t('search')} className="h-9 w-60 pl-9" /></div></div>
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">{isFarmer && <Badge variant="outline" aria-label="Demo mode: Farmer Portal activity is simulated" title="Demo mode: Farmer Portal activity is simulated"><span className="hidden sm:inline">DEMO MODE</span><span className="sm:hidden">DEMO</span></Badge>}{!isFarmer && adminSessionPayload?.session?.demo && <Badge variant="outline" aria-label="Demo administrator account" title="Demo administrator account — development and preview only"><span className="hidden sm:inline">DEMO ACCOUNT</span><span className="sm:hidden">DEMO</span></Badge>}{!isFarmer && <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? t('expandSidebar') : t('collapseSidebar')} title={collapsed ? t('expandSidebar') : t('collapseSidebar')} onClick={toggleSidebar}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button>}<label className="sr-only" htmlFor="portal-language">{t('language')}</label><select id="portal-language" aria-label={t('language')} value={language} onChange={(event) => changeLanguage(event.target.value as LanguageCode)} className="hidden h-8 max-w-28 rounded-md border border-border bg-background px-1.5 text-xs sm:block">{LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select><ThemeToggle /><Link href={`/portal/${roleId}/notifications`} aria-label={t('notifications')} className="inline-flex size-8 items-center justify-center rounded-lg transition-colors hover:bg-muted"><Bell /><span className="sr-only">{t('notifications')}</span></Link><Separator orientation="vertical" className="mx-1 hidden h-7 sm:block" /><div className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm font-medium sm:px-2"><Avatar className="size-8"><AvatarFallback className="bg-primary text-primary-foreground text-xs">{isFarmer ? farmerName.split(' ').map((part) => part[0]).join('').slice(0, 2) : adminInitials}</AvatarFallback></Avatar></div></div>
        </header>
        <main className="min-w-0 flex-1 p-3 sm:p-6 lg:p-8"><div className="mx-auto w-full max-w-[1600px]">{isFarmer && !farmerAuthenticated ? farmerAuthError ? <div className="mx-auto flex min-h-64 max-w-2xl flex-col items-start justify-center gap-4 rounded-2xl border bg-card p-6" role="alert"><div><p className="font-semibold">Could not verify your farmer session.</p><p className="mt-1 text-sm text-muted-foreground">{farmerAuthError}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => { setFarmerAuthError(null); setVerificationAttempt((attempt) => attempt + 1) }}>Retry session check</Button><Button variant="ghost" render={<Link href="/login/farmer" />} nativeButton={false}>Return to sign in</Button></div></div> : <div className="mx-auto flex min-h-64 max-w-2xl items-center justify-center rounded-2xl border bg-card p-6 text-sm text-muted-foreground" role="status">Verifying your farmer account…</div> : children}</div></main>
        {!isFarmer && <AssistantWidget role={roleId} />}
      </div>
    </div>
  )
}
