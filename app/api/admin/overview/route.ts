import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_API_TOKEN_COOKIE, getAdminSessionFromRequest } from '@/lib/server/admin-auth'
import { fetchAdminOverview, getBackendTokenForSession } from '@/lib/server/admin-data'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const session = getAdminSessionFromRequest(request)
  if (!session) {
    return NextResponse.json({ error: 'UNAUTHORIZED', message: 'Sign in to access the administrator dashboard.' }, { status: 401 })
  }
  const apiToken = request.cookies.get(ADMIN_API_TOKEN_COOKIE)?.value ?? null
  const backendToken = await getBackendTokenForSession(session, apiToken)
  const overview = await fetchAdminOverview(session, backendToken)
  return NextResponse.json({ ...overview, role: session.role }, { headers: { 'Cache-Control': 'no-store' } })
}
