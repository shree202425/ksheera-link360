import type { LucideIcon } from 'lucide-react'

export type RoleId =
  | 'farmer'
  | 'super-admin'
  | 'society-admin'
  | 'state-admin'
  | 'ai-doctor'
  | 'insurance-officer'

export type PageKind =
  | 'dashboard'
  | 'table'
  | 'analytics'
  | 'form'
  | 'chatbot'
  | 'help'
  | 'settings'
  | 'schemes'
  | 'roadmap'
  | 'passbook'
  | 'receipts'

export interface NavItem {
  label: string
  slug: string
  icon: LucideIcon
  kind: PageKind
  description?: string
  /** dataset key powering table / analytics pages */
  dataset?: string
  badge?: string
}

export interface NavSection {
  title: string
  items: NavItem[]
}

export interface RoleConfig {
  id: RoleId
  name: string
  shortName: string
  audience: string
  accent: string
  icon: LucideIcon
  sections: NavSection[]
}

export type StatTrend = 'up' | 'down' | 'flat'

export interface StatCardData {
  label: string
  value: string
  delta?: string
  trend?: StatTrend
  icon: LucideIcon
  hint?: string
}

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

export interface ColumnDef<T = Record<string, unknown>> {
  key: string
  header: string
  sortable?: boolean
  align?: 'left' | 'right' | 'center'
  render?: (row: T) => React.ReactNode
  accessor?: (row: T) => string | number
}
