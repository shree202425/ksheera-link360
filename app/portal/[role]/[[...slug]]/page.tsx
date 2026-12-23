import { notFound } from 'next/navigation'
import { PortalShell } from '@/components/portal/portal-shell'
import { PortalContent } from '@/components/portal/portal-content'
import { getRole, allSlugs } from '@/lib/portal-config'
import type { RoleId } from '@/types'

export function generateStaticParams() {
  return Object.keys({ farmer: true, 'super-admin': true, 'society-admin': true, 'state-admin': true, 'ai-doctor': true, 'insurance-officer': true }).flatMap((role) => [
    { role, slug: [] },
    ...allSlugs(role).filter((slug) => slug !== 'dashboard').map((slug) => ({ role, slug: [slug] })),
  ])
}

export default async function PortalPage({ params }: { params: Promise<{ role: string; slug?: string[] }> }) {
  const { role: roleParam, slug: slugParts } = await params
  const role = getRole(roleParam)
  if (!role) notFound()
  const slug = slugParts?.[0] ?? 'dashboard'
  if (!allSlugs(role.id).includes(slug)) notFound()
  return <PortalShell roleId={role.id}><PortalContent roleId={role.id} slug={slug} /></PortalShell>
}
