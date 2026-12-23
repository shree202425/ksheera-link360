import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { DatabaseZap } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

export function AdminEmptyState({
  icon: Icon = DatabaseZap,
  title,
  description,
  children,
}: {
  icon?: LucideIcon
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="p-0">
        <Empty className="border-0 py-14">
          <EmptyHeader className="max-w-md">
            <EmptyMedia variant="icon"><Icon /></EmptyMedia>
            <EmptyTitle className="text-base">{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
          {children && <EmptyContent>{children}</EmptyContent>}
        </Empty>
      </CardContent>
    </Card>
  )
}
