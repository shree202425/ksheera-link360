import { AuthFlow } from '@/components/auth/auth-flow'
import { getDemoCredentialsForUi } from '@/lib/server/admin-auth'

export const dynamic = 'force-dynamic'

export default function SuperAdminLoginPage() {
  return <AuthFlow type="super-admin" demoAccounts={getDemoCredentialsForUi()} />
}
