import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_ROLE_META, backendRoleToAdminRoleId, isAdminRoleId } from '@/lib/admin-roles'
import { backendApiBaseUrl, extractBackendMessage } from '@/lib/server/backend'
import {
  attachAdminApiTokenCookie,
  attachAdminSessionCookie,
  issueSessionForBackendUser,
} from '@/lib/server/admin-auth'

export const runtime = 'nodejs'

function failure(status: number, error: string, message: string) {
  return NextResponse.json({ error, message }, { status })
}

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return failure(400, 'INVALID_REQUEST', 'A valid verification request is required.')
  }
  const record = body && typeof body === 'object' ? body as Record<string, unknown> : {}
  const role = record.role
  const destination = typeof record.destination === 'string' ? record.destination.trim() : ''
  const code = typeof record.code === 'string' ? record.code.trim() : ''

  if (!isAdminRoleId(role)) return failure(400, 'INVALID_ROLE', 'Select one of the five administrator roles.')
  if (destination.length < 3 || !/^\d{6}$/.test(code)) {
    return failure(400, 'INVALID_REQUEST', 'Enter the 6-digit verification code sent to your registered contact.')
  }

  const baseUrl = backendApiBaseUrl()
  if (!baseUrl) return failure(503, 'AUTH_SERVICE_UNAVAILABLE', 'Live administrator verification requires the connected authentication service.')

  try {
    const verifyResponse = await fetch(`${baseUrl}/auth/admin/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destination, code, role: ADMIN_ROLE_META[role].backendCode }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
    const verifyPayload = await verifyResponse.json().catch(() => null) as Record<string, unknown> | null
    if (!verifyResponse.ok) {
      const message = extractBackendMessage(verifyPayload) ?? 'Unable to verify the code. Try again.'
      return failure(verifyResponse.status >= 500 ? 503 : 401, 'VERIFICATION_FAILED', message)
    }
    const data = (verifyPayload?.data ?? verifyPayload) as Record<string, unknown> | null
    const accessToken = typeof data?.access_token === 'string' ? data.access_token : undefined
    if (!accessToken) return failure(502, 'VERIFICATION_FAILED', 'Verification did not return an administrator session.')

    const meResponse = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    const mePayload = await meResponse.json().catch(() => null) as Record<string, unknown> | null
    const me = (mePayload?.data ?? mePayload) as Record<string, unknown> | null
    if (!meResponse.ok || !me) return failure(502, 'VERIFICATION_FAILED', 'Unable to confirm the authenticated administrator account.')

    const assignedRole = backendRoleToAdminRoleId(
      typeof me.role_code === 'string' ? me.role_code : typeof me.role === 'string' ? me.role : null,
    )
    if (assignedRole !== role) {
      await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ all_sessions: false }),
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      }).catch(() => undefined)
      return failure(403, 'ROLE_MISMATCH', 'This account is not assigned to the selected administrator role.')
    }

    const issued = issueSessionForBackendUser({
      id: typeof me.id === 'string' ? me.id : `backend:${destination}`,
      name: typeof me.full_name === 'string' && me.full_name ? me.full_name : ADMIN_ROLE_META[role].label,
      identifier: typeof me.identifier === 'string' && me.identifier ? me.identifier : destination,
      role: assignedRole,
      roleCode: ADMIN_ROLE_META[assignedRole].backendCode,
    })
    if (!issued) return failure(503, 'SESSION_UNAVAILABLE', 'Administrator sessions are not configured in this environment.')

    const response = NextResponse.json({ ok: true, redirect: ADMIN_ROLE_META[assignedRole].portalPath, role: assignedRole })
    attachAdminSessionCookie(response, issued.token, request)
    attachAdminApiTokenCookie(response, accessToken, request)
    return response
  } catch {
    return failure(503, 'AUTH_SERVICE_UNAVAILABLE', 'Live administrator verification requires the connected authentication service, which is currently unavailable.')
  }
}

export const dynamic = 'force-dynamic'
