import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Contêiner de conteúdo: 1200 px no desktop (margem de 120 px em 1440), 24 px de gutter no mobile
 * (414), 32 px em tablet.
 */
export function Container({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('mx-auto w-full max-w-page px-6 md:px-8', className)} {...props} />
}
