import { AuthFlow } from '@/components/auth/auth-flow'

export default function StateSelectionPage() {
  return <AuthFlow type="state-admin" initialStep="selection" />
}
