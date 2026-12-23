import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_ROLE_META, isAdminRoleId, type AdminRoleId } from '@/lib/admin-roles'
import { backendApiBaseUrl, extractBackendMessage } from '@/lib/server/backend'
import {
  attachAdminSessionCookie,
  authenticateDemoCredentials,
  isDemoAuthEnabled,
  issueSessionForDemoAccount,
} from '@/lib/server/admin-auth'

export const runtime = 'nodejs'

function failure(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status })
}

type BackendLoginResult =
  | { kind: 'otp-required' }
  | { kind: 'mismatch'; message: string }
  | { kind: 'rejected'; message: string }
  | { kind: 'unavailable' }

async function attemptBackendPasswordLogin(roleId: AdminRoleId, identifier: string, password: string): Promise<BackendLoginResult> {
  const baseUrl = backendApiBaseUrl()
  if (!baseUrl) return { kind: 'unavailable' }
  try {
    const response = await fetch(`${baseUrl}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier,
        email: identifier,
        password,
        role: ADMIN_ROLE_META[roleId].backendCode,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    const payload: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const message = extractBackendMessage(payload) ?? ''
      if (/not assigned to the selected role/i.test(message)) {
        return { kind: 'mismatch', message: 'This account is not assigned to the selected administrator role.' }
      }
      if (response.status >= 500) return { kind: 'unavailable' }
      return { kind: 'rejected', message: message || 'Incorrect administrator ID or password.' }
    }
    return { kind: 'otp-required' }
  } catch {
    return { kind: 'unavailable' }
  }
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return failure(400, 'INVALID_REQUEST', 'A valid sign-in request is required.')
  }
  const record = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const role = record.role
  const identifier = typeof record.identifier === 'string' ? record.identifier.trim() : ''
  const password = typeof record.password === 'string' ? record.password : ''

  if (!isAdminRoleId(role)) return failure(400, 'INVALID_ROLE', 'Select one of the five administrator roles.')
  if (identifier.length < 3 || identifier.length > 200 || password.length < 1 || password.length > 200) {
    return failure(400, 'INVALID_REQUEST', 'Enter your administrator ID and password.')
  }

  const demoEnabled = isDemoAuthEnabled()
  if (demoEnabled) {
    const outcome = authenticateDemoCredentials(role, identifier, password)
    if (outcome.kind === 'authenticated') {
      const issued = issueSessionForDemoAccount(role)
      if (!issued) return failure(503, 'SESSION_UNAVAILABLE', 'Administrator sessions are not configured in this environment.')
      const response = NextResponse.json({
        ok: true,
        demo: true,
        redirect: ADMIN_ROLE_META[role].portalPath,
        role,
      })
      attachAdminSessionCookie(response, issued.token, request)
      return response
    }
    if (outcome.kind === 'role-mismatch') {
      const article = /^[aeiou]/i.test(outcome.account.roleLabel) ? 'an' : 'a'
      return failure(403, 'ROLE_MISMATCH', `These credentials belong to ${article} ${outcome.account.roleLabel} account, not the selected ${ADMIN_ROLE_META[role].label} role.`)
    }
    if (outcome.kind === 'invalid-credentials') {
      return failure(401, 'INVALID_CREDENTIALS', 'Incorrect administrator ID or password.')
    }
  }

  const backendResult = await attemptBackendPasswordLogin(role, identifier, password)
  if (backendResult.kind === 'otp-required') {
    return NextResponse.json({ ok: true, requiresOtp: true, role, destination: identifier })
  }
  if (backendResult.kind === 'mismatch') return failure(403, 'ROLE_MISMATCH', backendResult.message)
  if (backendResult.kind === 'rejected') return failure(401, 'INVALID_CREDENTIALS', backendResult.message)
  return failure(503, 'AUTH_SERVICE_UNAVAILABLE', 'Live administrator sign-in requires the connected authentication service, which is currently unavailable.')
}

export const dynamic = 'force-dynamic'
