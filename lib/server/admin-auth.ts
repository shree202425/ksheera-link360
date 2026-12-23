import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import {
  ADMIN_ROLE_IDS,
  ADMIN_ROLE_META,
  isAdminRoleId,
  type AdminRoleId,
  type DemoCredentialView,
} from '@/lib/admin-roles'

export const ADMIN_SESSION_COOKIE = 'kl_admin_session'
export const ADMIN_API_TOKEN_COOKIE = 'kl_admin_api'
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60

export interface DemoAdminAccount {
  roleId: AdminRoleId
  roleCode: string
  roleLabel: string
  name: string
  identifier: string
  password: string
  scope: string
}

export const DEMO_ADMIN_ACCOUNTS: Record<AdminRoleId, DemoAdminAccount> = {
  'super-admin': {
    roleId: 'super-admin',
    roleCode: ADMIN_ROLE_META['super-admin'].backendCode,
    roleLabel: ADMIN_ROLE_META['super-admin'].label,
    name: 'Demo Super Admin',
    identifier: 'superadmin@ksheeralink.local',
    password: 'Admin@12345',
    scope: ADMIN_ROLE_META['super-admin'].scope,
  },
  'state-admin': {
    roleId: 'state-admin',
    roleCode: ADMIN_ROLE_META['state-admin'].backendCode,
    roleLabel: ADMIN_ROLE_META['state-admin'].label,
    name: 'Demo District Admin',
    identifier: 'district.admin@ksheeralink.local',
    password: 'Admin@12345',
    scope: ADMIN_ROLE_META['state-admin'].scope,
  },
  'society-admin': {
    roleId: 'society-admin',
    roleCode: ADMIN_ROLE_META['society-admin'].backendCode,
    roleLabel: ADMIN_ROLE_META['society-admin'].label,
    name: 'Demo Dairy Society Admin',
    identifier: 'society.admin@ksheeralink.local',
    password: 'Admin@12345',
    scope: ADMIN_ROLE_META['society-admin'].scope,
  },
  'ai-doctor': {
    roleId: 'ai-doctor',
    roleCode: ADMIN_ROLE_META['ai-doctor'].backendCode,
    roleLabel: ADMIN_ROLE_META['ai-doctor'].label,
    name: 'Demo Veterinary Doctor',
    identifier: 'vet.doctor@ksheeralink.local',
    password: 'Doctor@12345',
    scope: ADMIN_ROLE_META['ai-doctor'].scope,
  },
  'insurance-officer': {
    roleId: 'insurance-officer',
    roleCode: ADMIN_ROLE_META['insurance-officer'].backendCode,
    roleLabel: ADMIN_ROLE_META['insurance-officer'].label,
    name: 'Demo Insurance Officer',
    identifier: 'insurance.officer@ksheeralink.local',
    password: 'Insurance@12345',
    scope: ADMIN_ROLE_META['insurance-officer'].scope,
  },
}

export const DEMO_ADMIN_IDENTIFIERS = ADMIN_ROLE_IDS.map((roleId) => DEMO_ADMIN_ACCOUNTS[roleId].identifier.toLowerCase())

export function isDemoAuthEnabled(): boolean {
  if (process.env.DEMO_AUTH_ENABLED === 'true') return true
  if (process.env.DEMO_AUTH_ENABLED === 'false') return false
  if (process.env.VERCEL_ENV === 'production') return false
  if (process.env.VERCEL_ENV === 'preview') return true
  return process.env.NODE_ENV !== 'production'
}

export function getDemoCredentialsForUi(): DemoCredentialView[] {
  if (!isDemoAuthEnabled()) return []
  return ADMIN_ROLE_IDS.map((roleId) => {
    const account = DEMO_ADMIN_ACCOUNTS[roleId]
    return {
      roleId,
      roleLabel: account.roleLabel,
      name: account.name,
      identifier: account.identifier,
      password: account.password,
      scope: account.scope,
    }
  })
}

function isProductionDeployment() {
  return process.env.VERCEL_ENV === 'production' || (process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview')
}

// Non-production environments (local dev and Vercel previews) use a fixed
// development-only key so every route handler, worker, and server restart
// verifies the same session token. Production never falls back to this value.
const DEVELOPMENT_SESSION_SECRET = 'ksheeralink-development-only-admin-session-secret'

function sessionSecret(): string | null {
  const configured = (process.env.ADMIN_SESSION_SECRET ?? process.env.AUTH_SECRET ?? '').trim()
  if (configured) return configured
  if (isProductionDeployment()) {
    console.error('[v0] ADMIN_SESSION_SECRET is not configured; administrator sessions are disabled.')
    return null
  }
  return DEVELOPMENT_SESSION_SECRET
}

export interface AdminSession {
  sub: string
  role: AdminRoleId
  roleCode: string
  name: string
  identifier: string
  scope: string
  demo: boolean
  iat: number
  exp: number
}

function signPayload(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function createAdminSessionToken(input: Omit<AdminSession, 'iat' | 'exp'>, ttlSeconds = ADMIN_SESSION_TTL_SECONDS): string | null {
  const secret = sessionSecret()
  if (!secret) return null
  const now = Math.floor(Date.now() / 1000)
  const session: AdminSession = { ...input, iat: now, exp: now + ttlSeconds }
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url')
  return `${payload}.${signPayload(payload, secret)}`
}

export function verifyAdminSessionToken(token: string | undefined | null): AdminSession | null {
  if (!token) return null
  const secret = sessionSecret()
  if (!secret) return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const expected = signPayload(payload, secret)
  const signatureBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expected)
  if (signatureBuffer.length !== expectedBuffer.length || !timingSafeEqual(signatureBuffer, expectedBuffer)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<AdminSession>
    if (!isAdminRoleId(parsed.role) || typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number' || typeof parsed.identifier !== 'string') return null
    if (parsed.exp <= Math.floor(Date.now() / 1000)) return null
    return parsed as AdminSession
  } catch {
    return null
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies()
  return verifyAdminSessionToken(store.get(ADMIN_SESSION_COOKIE)?.value)
}

export function getAdminSessionFromRequest(request: NextRequest): AdminSession | null {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_SESSION_COOKIE)?.value)
}

function requestIsHttps(request?: NextRequest) {
  if (!request) return false
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
  return forwardedProto === 'https' || request.nextUrl.protocol === 'https:'
}

function cookieBaseOptions(maxAge: number, request?: NextRequest) {
  const https = requestIsHttps(request)
  const secure = https || process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview' || process.env.NODE_ENV === 'production'
  // v0 previews render inside an iframe, where browsers only keep cookies that
  // are SameSite=None; Secure. Production keeps Lax to limit cross-site sends.
  const sameSite = https && !isProductionDeployment() ? ('none' as const) : ('lax' as const)
  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge,
  }
}

export function attachAdminSessionCookie(response: NextResponse, token: string, request?: NextRequest) {
  response.cookies.set(ADMIN_SESSION_COOKIE, token, cookieBaseOptions(ADMIN_SESSION_TTL_SECONDS, request))
}

export function attachAdminApiTokenCookie(response: NextResponse, accessToken: string, request?: NextRequest) {
  response.cookies.set(ADMIN_API_TOKEN_COOKIE, accessToken, cookieBaseOptions(ADMIN_SESSION_TTL_SECONDS, request))
}

export function clearAdminAuthCookies(response: NextResponse, request?: NextRequest) {
  const options = { ...cookieBaseOptions(0, request), maxAge: 0 }
  response.cookies.set(ADMIN_SESSION_COOKIE, '', options)
  response.cookies.set(ADMIN_API_TOKEN_COOKIE, '', options)
}

type DigestInput = string

function digest(value: DigestInput) {
  return createHash('sha256').update(value, 'utf8').digest()
}

function safeEqual(left: string, right: string) {
  return timingSafeEqual(digest(left), digest(right))
}

export type DemoAuthOutcome =
  | { kind: 'authenticated'; account: DemoAdminAccount }
  | { kind: 'role-mismatch'; account: DemoAdminAccount }
  | { kind: 'invalid-credentials' }
  | { kind: 'not-demo' }

export function authenticateDemoCredentials(roleId: AdminRoleId, identifier: string, password: string): DemoAuthOutcome {
  const normalizedIdentifier = identifier.trim().toLowerCase()
  const account = ADMIN_ROLE_IDS.map((id) => DEMO_ADMIN_ACCOUNTS[id]).find((item) => item.identifier.toLowerCase() === normalizedIdentifier)
  if (!account) return { kind: 'not-demo' }
  if (!safeEqual(password, account.password)) return { kind: 'invalid-credentials' }
  if (account.roleId !== roleId) return { kind: 'role-mismatch', account }
  return { kind: 'authenticated', account }
}

export function issueSessionForDemoAccount(roleId: AdminRoleId): { token: string; session: AdminSession } | null {
  const account = DEMO_ADMIN_ACCOUNTS[roleId]
  const now = Math.floor(Date.now() / 1000)
  const sessionInput: Omit<AdminSession, 'iat' | 'exp'> = {
    sub: `demo:${account.identifier}`,
    role: account.roleId,
    roleCode: account.roleCode,
    name: account.name,
    identifier: account.identifier,
    scope: account.scope,
    demo: true,
  }
  const token = createAdminSessionToken(sessionInput)
  if (!token) return null
  return { token, session: { ...sessionInput, iat: now, exp: now + ADMIN_SESSION_TTL_SECONDS } }
}

export function issueSessionForBackendUser(input: { id: string; name: string; identifier: string; role: AdminRoleId; roleCode: string }): { token: string; session: AdminSession } | null {
  const now = Math.floor(Date.now() / 1000)
  const sessionInput: Omit<AdminSession, 'iat' | 'exp'> = {
    sub: input.id,
    role: input.role,
    roleCode: input.roleCode,
    name: input.name,
    identifier: input.identifier,
    scope: ADMIN_ROLE_META[input.role].scope,
    demo: false,
  }
  const token = createAdminSessionToken(sessionInput)
  if (!token) return null
  return { token, session: { ...sessionInput, iat: now, exp: now + ADMIN_SESSION_TTL_SECONDS } }
}

export function publicSessionView(session: AdminSession) {
  return {
    role: session.role,
    roleLabel: ADMIN_ROLE_META[session.role].label,
    name: session.name,
    identifier: session.identifier,
    scope: session.scope,
    demo: session.demo,
    expiresAt: session.exp * 1000,
    portalPath: ADMIN_ROLE_META[session.role].portalPath,
  }
}
