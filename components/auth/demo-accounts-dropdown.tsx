'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, Eye, EyeOff, KeyRound, Loader2, LogIn, ShieldCheck, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { AdminRoleId, DemoCredentialView } from '@/lib/admin-roles'

interface DemoAccountsDropdownProps {
  accounts: DemoCredentialView[]
  activeRoleId?: AdminRoleId
  signingInRole?: AdminRoleId | null
  onUse: (account: DemoCredentialView) => void
  onSignIn: (account: DemoCredentialView) => void
}

export function DemoAccountsDropdown({ accounts, activeRoleId, signingInRole = null, onUse, onSignIn }: DemoAccountsDropdownProps) {
  const [open, setOpen] = useState(false)
  const [showPasswords, setShowPasswords] = useState(true)
  const panelId = useId()
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  if (accounts.length === 0) return null

  const busy = signingInRole !== null

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-left transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><KeyRound className="size-4" /></span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-primary">Demo accounts &amp; passwords</span>
            <span className="block truncate text-xs text-muted-foreground">{accounts.length} demo logins available · development and preview only</span>
          </span>
        </span>
        <ChevronDown className={`size-4 shrink-0 text-primary transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div id={panelId} className="relative z-30 mt-2 rounded-xl border border-border bg-popover text-popover-foreground shadow-lg shadow-primary/5 sm:absolute sm:top-full sm:right-0 sm:left-0 sm:shadow-xl sm:shadow-primary/10">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <p className="text-xs font-semibold">All demo administrator accounts</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((current) => !current)}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              {showPasswords ? <EyeOff className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
              {showPasswords ? 'Hide passwords' : 'Show passwords'}
            </button>
          </div>
          <ul className="max-h-[22rem] divide-y divide-border/70 overflow-y-auto">
            {accounts.map((account) => (
              <li key={account.roleId} className="flex flex-col gap-2 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{account.roleLabel}</p>
                  {account.roleId === activeRoleId && <Badge variant="outline" className="text-[10px]">Selected role</Badge>}
                </div>
                <p className="text-[11px] text-muted-foreground">{account.name} · {account.scope}</p>
                <dl className="grid gap-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <UserRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <dt className="sr-only">User ID</dt>
                    <dd className="break-all font-mono">{account.identifier}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <KeyRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <dt className="sr-only">Password</dt>
                    <dd className="break-all font-mono">{showPasswords ? account.password : '••••••••••'}</dd>
                  </div>
                </dl>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" className="flex-1" disabled={busy} onClick={() => { onUse(account); setOpen(false) }}>Use credentials</Button>
                  <Button type="button" size="sm" className="flex-1" disabled={busy} onClick={() => onSignIn(account)}>
                    {signingInRole === account.roleId ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
                    Sign in
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
