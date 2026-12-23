import { AdminEntry } from '@/components/auth/admin-entry'
import { getDemoCredentialsForUi } from '@/lib/server/admin-auth'

export const dynamic = 'force-dynamic'

export default async function AdminAccessPage({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const query = await searchParams
  return <AdminEntry demoAccounts={getDemoCredentialsForUi()} sessionExpired={query.session === 'expired'} />
}
