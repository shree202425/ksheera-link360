'use client'

import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function LegalBackButton() {
  const router = useRouter()

  function goBack() {
    if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) {
      router.back()
      return
    }
    router.push('/')
  }

  return (
    <Button type="button" variant="ghost" className="-ml-3 gap-2" onClick={goBack} aria-label="Go back to the previous page">
      <ArrowLeft aria-hidden="true" className="size-4" />
      Back
    </Button>
  )
}
