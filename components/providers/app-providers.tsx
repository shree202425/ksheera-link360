'use client'

import { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { RoleId } from '@/types'
import { LanguageProvider } from './language-provider'

interface AppContextValue { roleId: RoleId; setRoleId: (role: RoleId) => void; language: 'en' | 'kn'; setLanguage: (language: 'en' | 'kn') => void; settings: Record<string, boolean>; setSetting: (key: string, value: boolean) => void }
const AppContext = createContext<AppContextValue | null>(null)

export function AppProviders({ children }: { children: ReactNode }) {
  const [roleId, setRoleId] = useState<RoleId>('farmer')
  const [language, setLanguage] = useState<'en' | 'kn'>('en')
  const [settings, setSettings] = useState<Record<string, boolean>>({ notifications: true, compact: false })
  const value = useMemo(() => ({ roleId, setRoleId, language, setLanguage, settings, setSetting: (key: string, value: boolean) => setSettings((current) => ({ ...current, [key]: value })) }), [roleId, language, settings])
  return <AppContext.Provider value={value}><LanguageProvider>{children}</LanguageProvider></AppContext.Provider>
}

export function useAppContext() { const context = useContext(AppContext); if (!context) throw new Error('useAppContext must be used inside AppProviders'); return context }
