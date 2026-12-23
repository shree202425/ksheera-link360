import Image from 'next/image'
import { cn } from '@/lib/utils'

export function Logo({
  className,
  showText = true,
}: {
  className?: string
  showText?: boolean
  tone?: 'default' | 'invert'
}) {
  return (
    <Image
      src="/images/ksheeralink-360-logo.png"
      alt="KsheeraLink 360"
      width={showText ? 72 : 40}
      height={showText ? 72 : 40}
      priority={showText}
      className={cn(
        'shrink-0 object-contain',
        showText ? 'size-[72px]' : 'size-10 object-cover object-top',
        className,
      )}
    />
  )
}
