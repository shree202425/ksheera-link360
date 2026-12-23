'use client'

import Link from 'next/link'
import { Languages, Menu } from 'lucide-react'
import { useLanguage, LANGUAGES } from '@/components/providers/language-provider'
import { Logo } from '@/components/brand/logo'
import { ThemeToggle } from '@/components/brand/theme-toggle'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

const links = [
  { key: 'platform', href: '#about' },
  { key: 'features', href: '#features' },
  { key: 'impact', href: '#stats' },
  { key: 'stories', href: '#stories' },
  { key: 'news', href: '#news' },
  { key: 'contact', href: '#contact' },
]

export function LandingHeader() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 glass">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:gap-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="KsheeraLink 360 home" className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Logo size="lg" priority /></Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {links.map((link) => <a key={link.href} href={link.href} className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">{t(link.key)}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Select language"><Languages className="size-4" /></Button>} />
            <DropdownMenuContent align="end" className="w-48">
              {LANGUAGES.map((item) => <DropdownMenuItem key={item.code} onClick={() => setLanguage(item.code)}>{item.label}{language === item.code ? ' ✓' : ''}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <Sheet>
            <SheetTrigger render={<Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu"><Menu /></Button>} />
            <SheetContent side="right" className="w-[min(20rem,88vw)]">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <div className="flex flex-col gap-1 p-4">
                <Logo size="lg" className="mb-4 self-start" />
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="mb-3 w-fit" aria-label="Select language"><Languages className="size-4" /></Button>} />
                  <DropdownMenuContent align="start" className="w-48">
                    {LANGUAGES.map((item) => <DropdownMenuItem key={item.code} onClick={() => setLanguage(item.code)}>{item.label}{language === item.code ? ' ✓' : ''}</DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu>
                {links.map((link) => <a key={link.href} href={link.href} className="rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{t(link.key)}</a>)}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
