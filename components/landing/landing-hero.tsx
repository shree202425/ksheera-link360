import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, PawPrint, ShieldCheck, Activity } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export function LandingHero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklch,var(--primary)_16%,transparent),transparent)]" />
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6">
          <h1 className="text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
            One digital ecosystem for every drop of{' '}
            <span className="text-primary">Karnataka&apos;s dairy economy</span>
          </h1>

          <p className="max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            KsheeraLink 360 unifies farmers, cooperative societies, veterinary care,
            livestock insurance and government administration into a single, secure,
            AI-driven platform — from the milk can to the treasury.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
<Link href="/login/farmer" className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"><PawPrint className="size-4" />Farmer Login<ArrowRight className="size-4" /></Link>
<Link href="/login/super-admin" className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"><ShieldCheck className="size-4" />Super Admin Login</Link>
          </div>

        </div>

        <div className="relative">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/20 via-accent/10 to-transparent blur-2xl" />
          <div className="overflow-hidden rounded-3xl border border-border shadow-2xl">
            <Image
              src="/hero-dairy.png"
              alt="Farmer at a modern dairy collection center using the KsheeraLink digital platform"
              width={1200}
              height={900}
              priority
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-border bg-card p-4 shadow-xl sm:block">
            <p className="text-xs font-medium text-muted-foreground">Milk Rate</p>
            <p className="mt-1 text-2xl font-bold">₹52.30 / litre</p>
            <p className="mt-1 flex items-center gap1 text-xs font-medium text-success">
              <Activity className="size-3" /> Current daily rate
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
