import { notFound } from 'next/navigation'
import { PortalShell } from '@/components/portal/portal-shell'
import { PortalContent } from '@/components/portal/portal-content'
import { getRole, allSlugs } from '@/lib/portal-config'

export const dynamic = 'force-dynamic'

export default async function PortalPage({ params }: { params: Promise<{ role: string; slug?: string[] }> }) {
  const { role: roleParam, slug: slugParts } = await params
  const role = getRole(roleParam)
  if (!role) notFound()
  const slug = slugParts?.[0] ?? 'dashboard'
  if (!allSlugs(role.id).includes(slug)) notFound()
  return <PortalShell roleId={role.id}><PortalContent roleId={role.id} slug={slug} /></PortalShell>
}
