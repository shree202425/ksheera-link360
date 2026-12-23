import type { RoleId } from '@/types'

export type LoginMethod = 'mobile' | 'farmer-id' | 'password'

export interface AuthRoleConfig {
  roleId: RoleId
  label: string
  eyebrow: string
  description: string
  identifierLabel: string
  identifierPlaceholder: string
  passwordLabel?: string
  loginMethod: LoginMethod
  forgotPassword: boolean
  register?: boolean
  twoStep?: boolean
  stateSelection?: boolean
  features: string[]
}

export const AUTH_ROLE_CONFIG: Record<RoleId, AuthRoleConfig> = {
  farmer: {
    roleId: 'farmer',
    label: 'Farmer Portal',
    eyebrow: 'Built for dairy families',
    description: 'View milk collection, payments, animal health, and benefits in one place.',
    identifierLabel: 'Mobile number',
    identifierPlaceholder: '+91 98765 43210',
    loginMethod: 'mobile',
    forgotPassword: true,
    register: true,
    features: ['Transparent digital passbook', 'Faster payment visibility', 'Animal health reminders'],
  },
  'super-admin': {
    roleId: 'super-admin',
    label: 'Super Admin Console',
    eyebrow: 'Trusted governance',
    description: 'Access the KsheeraLink 360 governance and operations console.',
    identifierLabel: 'User ID',
    identifierPlaceholder: 'admin@ksheeralink.gov.in',
    passwordLabel: 'Password',
    loginMethod: 'password',
    forgotPassword: true,
    twoStep: true,
    register: true,
    features: ['Role-based access and audit trails', 'Live state and society intelligence', 'Secure two-step authentication'],
  },
  'society-admin': {
    roleId: 'society-admin',
    label: 'Dairy Society Admin',
    eyebrow: 'Cooperative operations',
    description: 'Manage farmers, collection, rates, inventory, and society reporting.',
    identifierLabel: 'User ID',
    identifierPlaceholder: 'society.admin@kmf.coop',
    passwordLabel: 'Password',
    loginMethod: 'password',
    forgotPassword: true,
    register: true,
    twoStep: true,
    features: ['Collection desk controls', 'Farmer records at a glance', 'Society-ready reports'],
  },
  'state-admin': {
    roleId: 'state-admin',
    label: 'District Admin',
    eyebrow: 'District intelligence',
    description: 'Review assigned-district performance with secure location-aware access.',
    identifierLabel: 'User ID',
    identifierPlaceholder: 'district.admin@ksheeralink.local',
    passwordLabel: 'Password',
    loginMethod: 'password',
    forgotPassword: false,
    twoStep: true,
    stateSelection: true,
    features: ['District and society analytics', 'Policy management', 'Secure state selection'],
  },
  'insurance-officer': {
    roleId: 'insurance-officer',
    label: 'Insurance Officer',
    eyebrow: 'Livestock protection',
    description: 'Register animals, manage policies, inspect claims, and track settlement.',
    identifierLabel: 'User ID',
    identifierPlaceholder: 'officer@livestock-insure.in',
    passwordLabel: 'Password',
    loginMethod: 'password',
    forgotPassword: true,
    twoStep: true,
    features: ['Policy visibility', 'Claim inspection workflow', 'Renewal reminders'],
  },
  'ai-doctor': {
    roleId: 'ai-doctor',
    label: 'Veterinary Doctor Portal',
    eyebrow: 'Veterinary intelligence',
    description: 'Support animal health with clinical records and assisted care workflows.',
    identifierLabel: 'User ID',
    identifierPlaceholder: 'doctor@ksheeralink.gov.in',
    passwordLabel: 'Password',
    loginMethod: 'password',
    forgotPassword: true,
    twoStep: true,
    features: ['Animal health records', 'QR-enabled care history', 'Treatment reporting'],
  },
}

export const ADMIN_ROLE_OPTIONS: Array<{ roleId: Exclude<RoleId, 'farmer'>; label: string }> = [
  { roleId: 'super-admin', label: 'Super Admin' },
  { roleId: 'state-admin', label: 'District Admin' },
  { roleId: 'society-admin', label: 'Dairy Society Admin' },
  { roleId: 'ai-doctor', label: 'Veterinary Doctor' },
  { roleId: 'insurance-officer', label: 'Insurance Officer' },
]

export const ROLE_PATHS: RoleId[] = ['farmer', ...ADMIN_ROLE_OPTIONS.map(({ roleId }) => roleId)]

export function getAuthRole(type: string): AuthRoleConfig {
  return AUTH_ROLE_CONFIG[(type as RoleId)] ?? AUTH_ROLE_CONFIG.farmer
}
