import type { RoleId } from '@/types'

export type Permission = 'dashboard:view' | 'analytics:view' | 'records:read' | 'records:write' | 'reports:export' | 'users:manage' | 'roles:manage' | 'settings:manage' | 'audit:read' | 'scope:global' | 'scope:district' | 'scope:society' | 'scope:assigned'

const permissions: Record<RoleId, Permission[]> = {
  farmer: ['dashboard:view', 'records:read', 'scope:assigned'],
  'super-admin': ['dashboard:view', 'analytics:view', 'records:read', 'records:write', 'reports:export', 'users:manage', 'roles:manage', 'settings:manage', 'audit:read', 'scope:global'],
  'state-admin': ['dashboard:view', 'analytics:view', 'records:read', 'reports:export', 'scope:district'],
  'society-admin': ['dashboard:view', 'analytics:view', 'records:read', 'records:write', 'reports:export', 'scope:society'],
  'ai-doctor': ['dashboard:view', 'records:read', 'records:write', 'scope:assigned'],
  'insurance-officer': ['dashboard:view', 'records:read', 'records:write', 'reports:export', 'scope:assigned'],
}

export const ROLE_PERMISSION_LABELS: Record<Permission, string> = {
  'dashboard:view': 'View dashboard', 'analytics:view': 'View analytics', 'records:read': 'Read authorised records', 'records:write': 'Create and update authorised records', 'reports:export': 'Export authorised reports', 'users:manage': 'Manage admin users', 'roles:manage': 'Configure role permissions', 'settings:manage': 'Manage platform settings', 'audit:read': 'Read audit activity', 'scope:global': 'Global platform scope', 'scope:district': 'Assigned district scope', 'scope:society': 'Assigned society scope', 'scope:assigned': 'Assigned service scope',
}

export function hasPermission(roleId: RoleId, permission: Permission) {
  return permissions[roleId].includes(permission)
}

export function getPermissions(roleId: RoleId) {
  return permissions[roleId]
}

export function canViewRoute(roleId: RoleId, slug: string) {
  if (roleId === 'super-admin') return true
  if (['users', 'roles', 'permissions', 'audit-logs', 'backup', 'restore'].includes(slug)) return false
  if (slug.includes('analytics') || slug === 'revenue' || slug === 'heat-maps') return hasPermission(roleId, 'analytics:view')
  return true
}
