'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

type RecordPaginationProps = {
  page: number
  pages: number
  onPage: (page: number) => void
  total?: number
  pageSize?: number
  label?: string
}

export function RecordPagination({ page, pages, onPage, total, pageSize, label = 'Pagination' }: RecordPaginationProps) {
  if (pages <= 1) return null
  const showRange = typeof total === 'number' && typeof pageSize === 'number'
  const first = showRange ? (page - 1) * pageSize + 1 : 0
  const last = showRange ? Math.min(page * pageSize, total) : 0

  return (
    <nav aria-label={label} className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        <span className="font-medium text-foreground">Page {page} of {pages}</span>
        {showRange && <span className="hidden sm:inline">{` · Showing ${first}–${last} of ${total}`}</span>}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1 sm:flex-none" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={`Go to previous page, page ${page - 1}`}>
          <ChevronLeft data-icon="inline-start" aria-hidden="true" />
          Previous
        </Button>
        <Button variant="outline" size="sm" className="flex-1 sm:flex-none" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={`Go to next page, page ${page + 1}`}>
          Next
          <ChevronRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}
