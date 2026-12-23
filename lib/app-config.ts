import type { RoleId } from '@/types'

export const appConfig = { name: 'KsheeraLink 360', version: '0.1.0', locale: 'en-IN', supportEmail: 'support@ksheeralink.gov.in' } as const
export const portalRoutes = { farmer: '/portal/farmer', societyAdmin: '/portal/society-admin', stateAdmin: '/portal/state-admin', insurance: '/portal/insurance-officer', veterinaryDoctor: '/portal/ai-doctor', superAdmin: '/portal/super-admin' } satisfies Record<string, string>
export const permissions: Record<RoleId, string[]> = { farmer: ['read:own'], 'society-admin': ['read:society', 'write:collection'], 'state-admin': ['read:state', 'read:analytics'], 'insurance-officer': ['read:claims', 'write:claims'], 'ai-doctor': ['read:animals', 'write:appointments'], 'super-admin': ['read:all', 'write:all'] }
export const featureFlags = { apiMock: true, analytics: true, helpChatbot: true } as const
