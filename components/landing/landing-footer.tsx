import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

const columns = [
  {
    title: 'Portals',
    links: [
      { label: 'Farmer Login', href: '/login/farmer' },
      { label: 'Super Admin', href: '/login/super-admin' },
      { label: 'Society Admin', href: '/login/society-admin' },
      { label: 'State KMF', href: '/login/state-admin' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Government Schemes', href: '#about' },
      { label: 'News', href: '#news' },
      { label: 'Success Stories', href: '#stories' },
      { label: 'Help Center', href: '#about' },
    ],
  },
]

export function LandingFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(2,1fr)]">
          <div className="max-w-xs">
            <Logo size="lg" />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              A Karnataka-first digital infrastructure for the dairy economy —
              connecting farmers, societies, veterinarians, insurers and government.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold">{col.title}</h4>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row">
          <p>© 2026 KsheeraLink 360. A Digital Dairy Public Infrastructure initiative.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
            <Link href="/accessibility" className="hover:text-foreground">Accessibility</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
