import { notFound, redirect } from 'next/navigation'
import { getRole } from '@/lib/portal-config'
import { ADMIN_ROLE_META } from '@/lib/admin-roles'
import { getAdminSession } from '@/lib/server/admin-auth'

export const dynamic = 'force-dynamic'

export default async function PortalRoleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ role: string }> }) {
  const { role } = await params
  if (!getRole(role)) notFound()

  if (role === 'farmer') {
    // An authenticated administrator session must never open the Farmer Portal.
    // Farmer sessions have no administrator cookie and keep their existing flow.
    const adminSession = await getAdminSession()
    if (adminSession) redirect(ADMIN_ROLE_META[adminSession.role].portalPath)
    return children
  }

  const session = await getAdminSession()
  if (!session) redirect(`/login/${role}?session=expired`)
  if (session.role !== role) redirect(`/portal/${session.role}`)

  return children
}
