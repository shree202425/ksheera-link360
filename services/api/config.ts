const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim()

export const apiConfig = {
  baseUrl: configuredApiUrl
    ? configuredApiUrl.replace(/\/+$/, '')
    : '/api/v1',
  timeoutMs: 12_000,
  mock: process.env.NEXT_PUBLIC_API_MOCK === 'true',
} as const

export const apiEndpoints = {
  dashboard: '/dashboard/overview',
  farmers: '/farmers',
  milk: '/milk/collections',
  payments: '/payments',
  products: '/products',
  appointments: '/appointments',
  coupons: '/coupons',
  reports: '/reports',
  notifications: '/notifications',
  animals: '/animals',
  insurance: '/insurance/claims',
  doctors: '/doctors',
  users: '/users',
  roles: '/roles',
  analytics: '/analytics',
} as const

export type ApiEndpoint = keyof typeof apiEndpoints
