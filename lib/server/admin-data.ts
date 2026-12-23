import { ADMIN_ROLE_META, type AdminRoleId } from '@/lib/admin-roles'
import { backendApiBaseUrl, extractBackendMessage } from '@/lib/server/backend'
import type { AdminSession } from '@/lib/server/admin-auth'

export interface AdminColumn {
  key: string
  header: string
  tone?: boolean
}

export type AdminResourceResult =
  | { status: 'ok'; available: true; records: Record<string, unknown>[]; total: number; columns: AdminColumn[]; source: 'database' }
  | { status: 'unavailable'; available: false; reason: 'not-connected' | 'service-unavailable'; records: []; total: 0; columns: AdminColumn[]; message: string }
  | { status: 'forbidden'; message: string }

interface ResourceEndpoint {
  reportType: string
  roles: AdminRoleId[]
}

// Only registers that are backed by real database tables are wired here.
// In-memory backend demo services are intentionally never used for admin registers.
export const ADMIN_RESOURCE_ENDPOINTS: Record<string, ResourceEndpoint> = {
  farmers: { reportType: 'farmers', roles: ['super-admin', 'state-admin', 'society-admin'] },
  'milk-collection': { reportType: 'milk-collection', roles: ['super-admin', 'state-admin', 'society-admin'] },
  payments: { reportType: 'payments', roles: ['super-admin', 'state-admin', 'society-admin'] },
  appointments: { reportType: 'appointments', roles: ['super-admin', 'state-admin', 'society-admin', 'ai-doctor'] },
  animals: { reportType: 'animals', roles: ['super-admin', 'state-admin', 'society-admin', 'ai-doctor', 'insurance-officer'] },
  policies: { reportType: 'policies', roles: ['super-admin', 'state-admin', 'society-admin', 'insurance-officer'] },
  claims: { reportType: 'claims', roles: ['super-admin', 'insurance-officer'] },
  vaccinations: { reportType: 'vaccinations', roles: ['super-admin', 'ai-doctor'] },
  treatments: { reportType: 'treatments', roles: ['super-admin', 'ai-doctor'] },
}

export function isResourceMapped(resource: string) {
  return Object.prototype.hasOwnProperty.call(ADMIN_RESOURCE_ENDPOINTS, resource)
}

export function canRoleAccessResource(role: AdminRoleId, resource: string) {
  return ADMIN_RESOURCE_ENDPOINTS[resource]?.roles.includes(role) ?? false
}

export async function getBackendTokenForSession(session: AdminSession, apiToken: string | null): Promise<string | null> {
  if (!session.demo) return apiToken ?? null
  const baseUrl = backendApiBaseUrl()
  if (!baseUrl) return null
  try {
    const response = await fetch(`${baseUrl}/auth/admin/demo-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: session.roleCode }),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) return null
    const payload = await response.json().catch(() => null) as { access_token?: string; data?: { access_token?: string } } | null
    return payload?.data?.access_token ?? payload?.access_token ?? null
  } catch {
    return null
  }
}

const PRIORITY_KEYS = ['id', 'identifier', 'farmer_id', 'animal_id', 'full_name', 'name', 'tag_number', 'status', 'created_at', 'updated_at']

function humanize(key: string): string {
  if (/^id$/i.test(key)) return 'ID'
  const lower = key.toLowerCase()
  if (lower.endsWith('_id')) return `${humanize(key.slice(0, -3))} ID`
  return key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function sanitizeValue(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
  if (value instanceof Date) return value.toISOString()
  try {
    return JSON.stringify(value).slice(0, 200)
  } catch {
    return String(value)
  }
}

function buildColumns(rows: Record<string, unknown>[]): AdminColumn[] {
  const keys: string[] = []
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!keys.includes(key)) keys.push(key)
    }
  }
  const ordered = [
    ...PRIORITY_KEYS.filter((key) => keys.includes(key)),
    ...keys.filter((key) => !PRIORITY_KEYS.includes(key)).sort(),
  ].slice(0, 12)
  return ordered.map((key) => ({ key, header: humanize(key), tone: key === 'status' }))
}

function unavailable(reason: 'not-connected' | 'service-unavailable', message: string): AdminResourceResult {
  return { status: 'unavailable', available: false, reason, records: [], total: 0, columns: [], message }
}

export async function fetchAdminResource(session: AdminSession, resource: string, backendToken: string | null): Promise<AdminResourceResult> {
  const endpoint = ADMIN_RESOURCE_ENDPOINTS[resource]
  if (!endpoint) {
    return unavailable('not-connected', 'This register is not connected to a live database source yet.')
  }
  if (!endpoint.roles.includes(session.role)) {
    return { status: 'forbidden', message: 'This register is outside your role’s authorised scope.' }
  }
  const baseUrl = backendApiBaseUrl()
  if (!baseUrl || !backendToken) {
    return unavailable('service-unavailable', 'The administration API could not be reached, so live records are not available.')
  }
  try {
    const response = await fetch(`${baseUrl}/analytics/reports/${endpoint.reportType}?format=json&limit=500`, {
      headers: { Authorization: `Bearer ${backendToken}`, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    const payload = await response.json().catch(() => null) as {
      available?: boolean
      rows?: unknown
      columns?: unknown
      total?: unknown
    } | null
    if (response.status === 403) {
      return { status: 'forbidden', message: extractBackendMessage(payload) ?? 'This register is outside your role’s authorised scope.' }
    }
    if (!response.ok) {
      return unavailable('service-unavailable', 'The administration API could not return this register right now.')
    }
    if (payload?.available === false) {
      return unavailable('not-connected', 'The database table backing this register is not available yet.')
    }
    const rawRows = Array.isArray(payload?.rows) ? payload.rows : []
    const records = rawRows
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && !Array.isArray(row)))
      .map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, sanitizeValue(value)])))
    const total = typeof payload?.total === 'number' ? payload.total : records.length
    return {
      status: 'ok',
      available: true,
      records,
      total,
      columns: buildColumns(records),
      source: 'database',
    }
  } catch {
    return unavailable('service-unavailable', 'The administration API could not be reached, so live records are not available.')
  }
}

export const OVERVIEW_TABLES: Record<AdminRoleId, string[]> = {
  'super-admin': ['farmers', 'milk_collections', 'payments', 'appointments', 'animals', 'insurance_policies'],
  'state-admin': ['farmers', 'milk_collections', 'payments', 'appointments', 'insurance_policies'],
  'society-admin': ['farmers', 'milk_collections', 'payments', 'appointments'],
  'ai-doctor': ['animals', 'appointments'],
  'insurance-officer': ['insurance_policies'],
}

const OVERVIEW_LABELS: Record<string, string> = {
  farmers_count: 'Farmers registered',
  milk_collections_count: 'Milk collection records',
  payments_count: 'Payment records',
  appointments_count: 'Appointments',
  animals_count: 'Animals registered',
  insurance_policies_count: 'Insurance policies',
}

export interface OverviewMetric {
  key: string
  label: string
  value: number
}

export interface OverviewResult {
  available: boolean
  generatedAt: string | null
  metrics: OverviewMetric[]
  missing: string[]
  message?: string
}

export async function fetchAdminOverview(session: AdminSession, backendToken: string | null): Promise<OverviewResult> {
  const baseUrl = backendApiBaseUrl()
  if (!baseUrl || !backendToken) {
    return {
      available: false,
      generatedAt: null,
      metrics: [],
      missing: [],
      message: 'The administration API could not be reached, so live operational counts are not available.',
    }
  }
  try {
    const response = await fetch(`${baseUrl}/analytics/dashboard`, {
      headers: { Authorization: `Bearer ${backendToken}`, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) {
      return { available: false, generatedAt: null, metrics: [], missing: [], message: 'The administration API did not return dashboard data for your role.' }
    }
    const payload = await response.json().catch(() => null) as {
      available?: boolean
      generated_at?: string
      kpis?: Array<{ key?: string; value?: unknown }>
      metadata?: { missing_tables?: unknown }
    } | null
    if (!payload || payload.available === false) {
      return { available: false, generatedAt: payload?.generated_at ?? null, metrics: [], missing: [], message: 'No live operational counts are available for your role yet.' }
    }
    const allowedKeys = new Set(OVERVIEW_TABLES[session.role].map((table) => `${table}_count`))
    const metrics = (Array.isArray(payload.kpis) ? payload.kpis : [])
      .filter((kpi) => typeof kpi.key === 'string' && allowedKeys.has(kpi.key))
      .map((kpi) => {
        const numeric = Number(kpi.value)
        return {
          key: String(kpi.key),
          label: OVERVIEW_LABELS[String(kpi.key)] ?? String(kpi.key).replace(/_/g, ' '),
          value: Number.isFinite(numeric) ? numeric : 0,
        }
      })
    const missing = Array.isArray(payload.metadata?.missing_tables)
      ? (payload.metadata?.missing_tables as unknown[]).filter((item): item is string => typeof item === 'string' && OVERVIEW_TABLES[session.role].includes(item))
      : []
    return {
      available: true,
      generatedAt: typeof payload.generated_at === 'string' ? payload.generated_at : null,
      metrics,
      missing,
    }
  } catch {
    return {
      available: false,
      generatedAt: null,
      metrics: [],
      missing: [],
      message: 'The administration API could not be reached, so live operational counts are not available.',
    }
  }
}

export function roleScopeLabel(role: AdminRoleId) {
  return ADMIN_ROLE_META[role].scope
}
