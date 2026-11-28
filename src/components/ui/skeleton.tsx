import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/**
 * Placeholder de carregamento. Preserva as dimensões dadas por `className` (ex.: `h-64 w-full`,
 * `aspect-square`) para evitar deslocamento de layout. O shimmer é desligado em
 * `prefers-reduced-motion` (classe `motion-reduce:animate-none` + regra global em index.css).
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        'animate-shimmer rounded-md bg-[linear-gradient(90deg,var(--color-surface)_25%,var(--color-surface-strong)_50%,var(--color-surface)_75%)] bg-[length:200%_100%] motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  )
}
