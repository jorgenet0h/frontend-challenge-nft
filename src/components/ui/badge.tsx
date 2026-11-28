import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium uppercase', {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground',
      outline: 'border border-line text-accent',
      muted: 'bg-surface text-muted',
      success: 'bg-success/15 text-success',
      danger: 'bg-danger/15 text-danger',
    },
  },
  defaultVariants: { variant: 'default' },
})

export function Badge({ className, variant, ...props }: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}
