import { NextResponse, type NextRequest } from 'next/server'
import { backendApiBaseUrl } from '@/lib/server/backend'
import { ADMIN_API_TOKEN_COOKIE, clearAdminAuthCookies, getAdminSessionFromRequest } from '@/lib/server/admin-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const session = getAdminSessionFromRequest(request)
  const backendToken = request.cookies.get(ADMIN_API_TOKEN_COOKIE)?.value
  const baseUrl = backendApiBaseUrl()

  if (session && !session.demo && backendToken && baseUrl) {
    try {
      await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${backendToken}` },
        body: JSON.stringify({ all_sessions: false }),
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      })
    } catch {
      // The browser session is still cleared when the backend cannot be reached.
    }
  }

  const response = NextResponse.json({ ok: true })
  clearAdminAuthCookies(response, request)
  return response
}
