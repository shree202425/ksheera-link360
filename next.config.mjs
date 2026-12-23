/** @type {import('next').NextConfig} */
const demoAuthEnabled = process.env.DEMO_AUTH_ENABLED === 'false'
  ? false
  : process.env.DEMO_AUTH_ENABLED === 'true'
    || process.env.VERCEL_ENV === 'preview'
    || (process.env.VERCEL_ENV !== 'production' && process.env.NODE_ENV !== 'production')

const nextConfig = {
  env: {
    NEXT_PUBLIC_DEMO_AUTH_ENABLED: demoAuthEnabled ? 'true' : 'false',
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
        { key: 'Content-Security-Policy-Report-Only', value: "default-src 'self'; img-src 'self' data: https:; font-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self' https:; frame-ancestors 'self';" },
      ],
    }]
  },
}

export default nextConfig
