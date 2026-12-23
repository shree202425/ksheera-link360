import Image from 'next/image'
import { cn } from '@/lib/utils'

const LOGO_SOURCE = {
  src: '/images/ksheeralink-logo.png',
  width: 1422,
  height: 1106,
}

const logoSizes = {
  sm: 'h-10 sm:h-12',
  md: 'h-12 sm:h-14',
  lg: 'h-14 sm:h-16 lg:h-20',
} as const

export type LogoSize = keyof typeof logoSizes

export function Logo({
  className,
  size = 'md',
  priority = false,
}: {
  className?: string
  size?: LogoSize
  priority?: boolean
}) {
  return (
    <Image
      src={LOGO_SOURCE.src}
      alt="KsheeraLink 360"
      width={LOGO_SOURCE.width}
      height={LOGO_SOURCE.height}
      priority={priority}
      className={cn('h-auto w-auto max-w-full shrink-0 select-none object-contain', logoSizes[size], className)}
    />
  )
}
