import { AuthUtility } from '@/components/auth/auth-utility'

export default async function ForgotPasswordPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params
  return <AuthUtility type={type} mode="forgot" />
}
