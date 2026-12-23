import { NextResponse, type NextRequest } from 'next/server'
import { ADMIN_API_TOKEN_COOKIE, getAdminSessionFromRequest } from '@/lib/server/admin-auth'
import { fetchAdminResource, getBackendTokenForSession } from '@/lib/server/admin-data'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest, context: { params: Promise<{ resource: string }> }) {
  const session = getAdminSessionFromRequest(request)
  if (!session) {
    return NextResponse.json({ error: 'UNAUTHORIZED', message: 'Sign in to access administrator registers.' }, { status: 401 })
  }
  const { resource: rawResource } = await context.params
  const resource = decodeURIComponent(rawResource ?? '').trim().toLowerCase()
  if (!/^[a-z0-9-]{1,64}$/.test(resource)) {
    return NextResponse.json({ error: 'INVALID_RESOURCE', message: 'Unknown register.' }, { status: 400 })
  }

  const apiToken = request.cookies.get(ADMIN_API_TOKEN_COOKIE)?.value ?? null
  const backendToken = await getBackendTokenForSession(session, apiToken)
  const result = await fetchAdminResource(session, resource, backendToken)

  if (result.status === 'forbidden') {
    return NextResponse.json({ error: 'FORBIDDEN', message: result.message }, { status: 403 })
  }
  if (result.status === 'unavailable') {
    return NextResponse.json({
      available: false,
      reason: result.reason,
      records: [],
      total: 0,
      columns: [],
      message: result.message,
    }, { headers: { 'Cache-Control': 'no-store' } })
  }
  return NextResponse.json({
    available: true,
    source: result.source,
    records: result.records,
    total: result.total,
    columns: result.columns,
  }, { headers: { 'Cache-Control': 'no-store' } })
}
