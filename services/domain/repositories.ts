import { apiConfig, apiEndpoints } from '@/services/api/config'
import { mockGet, mockMutation } from '@/services/api/mock-transport'
import { apiClient, isDemoTransportEnabled } from '@/services/api/client'
import type { ResourceList } from './types'

export interface ResourceRepository { list(resource: string): Promise<ResourceList>; create<T>(resource: string, payload: T): Promise<T> }

const resourceEndpoints: Record<string, string> = {
  farmers: '/farmers',
  milk: '/milk-collections',
  'milk-collection': '/milk-collections',
  payments: '/payments',
  products: '/products',
  appointments: '/appointments',
  coupons: '/coupons',
  animals: '/animals',
  insurance: '/insurance/claims',
  applications: '/insurance/applications',
  policies: '/insurance/policies',
  claims: '/insurance/claims',
  treatments: '/treatments',
  vaccinations: '/vaccinations',
  notifications: '/notifications',
}

function normalizeResourceList(payload: unknown): ResourceList {
  const body = payload && typeof payload === 'object' ? payload as Record<string, unknown> : {}
  const rawRows = Array.isArray(payload) ? payload : Array.isArray(body.items) ? body.items : Array.isArray(body.data) ? body.data : []
  const items = rawRows.filter((row): row is Record<string, string | number> => Boolean(row && typeof row === 'object'))
  const keys = Array.from(new Set(items.flatMap((row) => Object.keys(row))))
  return {
    items,
    columns: keys.map((key) => ({ key, header: key.replace(/_/g, ' ').replace(/\\b\\w/g, (letter) => letter.toUpperCase()) })),
    total: typeof body.pagination === 'object' && body.pagination && typeof (body.pagination as Record<string, unknown>).total === 'number'
      ? (body.pagination as Record<string, number>).total
      : items.length,
  }
}

export class ApiResourceRepository implements ResourceRepository {
  async list(resource: string) {
    const endpoint = resourceEndpoints[resource] ?? apiEndpoints[resource as keyof typeof apiEndpoints] ?? `/${resource}`
    return normalizeResourceList(await apiClient.get<unknown>(endpoint))
  }
  async create<T>(resource: string, payload: T) {
    const endpoint = resourceEndpoints[resource] ?? apiEndpoints[resource as keyof typeof apiEndpoints] ?? `/${resource}`
    return apiClient.post<T>(endpoint, payload)
  }
}

export class MockResourceRepository implements ResourceRepository {
  async list(resource: string) { return mockGet<ResourceList>(`/${resource}`) }
  async create<T>(_resource: string, payload: T) { return mockMutation(payload) }
}

export const resourceRepository: ResourceRepository = {
  list: (resource) => (apiConfig.mock || isDemoTransportEnabled() ? new MockResourceRepository() : new ApiResourceRepository()).list(resource),
  create: <T>(resource: string, payload: T) => (apiConfig.mock || isDemoTransportEnabled() ? new MockResourceRepository() : new ApiResourceRepository()).create(resource, payload),
}
