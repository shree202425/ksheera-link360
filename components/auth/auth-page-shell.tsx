import type { ReactNode } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'

export function AuthPageShell({
  children,
  homeHref = '/',
}: {
  children: ReactNode
  homeHref?: string
}) {
  return (
    <main className="flex min-h-dvh flex-col bg-secondary/40">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-5">
        <Link
          href={homeHref}
          aria-label="KsheeraLink 360 home"
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo size="md" priority />
        </Link>
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center px-4 pb-10 pt-2 sm:px-8 sm:pb-14">
        {children}
      </div>
    </main>
  )
}
