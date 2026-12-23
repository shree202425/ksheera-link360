import { AuthFlow } from '@/components/auth/auth-flow'
import { getDemoCredentialsForUi } from '@/lib/server/admin-auth'

export const dynamic = 'force-dynamic'

export default async function LoginPage({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: Promise<{ session?: string }> }) {
  const [{ type }, query] = await Promise.all([params, searchParams])
  return <AuthFlow type={type} sessionExpired={query.session === 'expired'} demoAccounts={getDemoCredentialsForUi()} />
}
