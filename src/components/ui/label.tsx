import type { ComponentProps } from 'react'
import { Label as LabelPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

interface LabelProps extends ComponentProps<typeof LabelPrimitive.Root> {
  /** Mostra o asterisco de obrigatório (decorativo; use `required` no campo). */
  required?: boolean
}

export function Label({ className, required, children, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn('flex items-center gap-1 text-sm leading-none text-foreground select-none', className)}
      {...props}
    >
      {children}
      {required ? (
        <span aria-hidden="true" className="text-danger">
          *
        </span>
      ) : null}
    </LabelPrimitive.Root>
  )
}
