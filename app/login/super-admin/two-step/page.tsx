import { AuthFlow } from '@/components/auth/auth-flow'

export default function SuperAdminTwoStepPage() {
  return <AuthFlow type="super-admin" initialStep="otp" />
}
