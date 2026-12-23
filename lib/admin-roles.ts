import type { RoleId } from '@/types'

export type AdminRoleId = Exclude<RoleId, 'farmer'>

export const ADMIN_ROLE_IDS: AdminRoleId[] = [
  'super-admin',
  'state-admin',
  'society-admin',
  'ai-doctor',
  'insurance-officer',
]

export interface AdminRoleMeta {
  label: string
  scope: string
  dashboardTitle: string
  backendCode: string
  portalPath: string
}

export const ADMIN_ROLE_META: Record<AdminRoleId, AdminRoleMeta> = {
  'super-admin': {
    label: 'Super Admin',
    scope: 'Karnataka State · all districts',
    dashboardTitle: 'Super Admin Dashboard',
    backendCode: 'SUPER_ADMIN',
    portalPath: '/portal/super-admin',
  },
  'state-admin': {
    label: 'District Admin',
    scope: 'Assigned district',
    dashboardTitle: 'District Admin Dashboard',
    backendCode: 'STATE_KMF_ADMIN',
    portalPath: '/portal/state-admin',
  },
  'society-admin': {
    label: 'Dairy Society Admin',
    scope: 'Assigned cooperative society',
    dashboardTitle: 'Dairy Society Admin Dashboard',
    backendCode: 'SOCIETY_ADMIN',
    portalPath: '/portal/society-admin',
  },
  'ai-doctor': {
    label: 'Veterinary Doctor',
    scope: 'Assigned veterinary circle',
    dashboardTitle: 'Veterinary Doctor Dashboard',
    backendCode: 'AI_DOCTOR',
    portalPath: '/portal/ai-doctor',
  },
  'insurance-officer': {
    label: 'Insurance Officer',
    scope: 'Livestock insurance desk',
    dashboardTitle: 'Insurance Officer Dashboard',
    backendCode: 'INSURANCE_OFFICER',
    portalPath: '/portal/insurance-officer',
  },
}

export interface DemoCredentialView {
  roleId: AdminRoleId
  roleLabel: string
  name: string
  identifier: string
  password: string
  scope: string
}

export function isAdminRoleId(value: unknown): value is AdminRoleId {
  return typeof value === 'string' && (ADMIN_ROLE_IDS as string[]).includes(value)
}

export function backendRoleToAdminRoleId(value: string | null | undefined): AdminRoleId | null {
  const normalized = (value ?? '').trim().replace(/-/g, '_').toUpperCase()
  switch (normalized) {
    case 'SUPER_ADMIN':
      return 'super-admin'
    case 'STATE_KMF_ADMIN':
    case 'STATE_ADMIN':
    case 'DISTRICT_ADMIN':
      return 'state-admin'
    case 'SOCIETY_ADMIN':
      return 'society-admin'
    case 'AI_DOCTOR':
    case 'VETERINARY_DOCTOR':
    case 'DOCTOR':
      return 'ai-doctor'
    case 'INSURANCE_OFFICER':
      return 'insurance-officer'
    default:
      return null
  }
}
