import { NextResponse, type NextRequest } from 'next/server'
import { getAdminSessionFromRequest, publicSessionView } from '@/lib/server/admin-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function GET(request: NextRequest) {
  const session = getAdminSessionFromRequest(request)
  if (!session) return NextResponse.json({ authenticated: false }, { status: 200 })
  return NextResponse.json({ authenticated: true, session: publicSessionView(session) }, { headers: { 'Cache-Control': 'no-store' } })
}
