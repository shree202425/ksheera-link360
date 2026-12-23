import { AuthFlow } from '@/components/auth/auth-flow'

export default async function LoginPage({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: Promise<{ session?: string }> }) {
  const [{ type }, query] = await Promise.all([params, searchParams])
  return <AuthFlow type={type} sessionExpired={query.session === 'expired'} />
}
