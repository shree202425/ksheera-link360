import { AuthFlow } from '@/components/auth/auth-flow'

export default async function OtpPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params
  return <AuthFlow type={type} initialStep="otp" />
}
