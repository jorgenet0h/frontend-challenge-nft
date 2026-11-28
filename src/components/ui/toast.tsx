import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Toast as ToastPrimitive } from 'radix-ui'
import { cva } from 'class-variance-authority'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ToastVariant = 'info' | 'success' | 'error'

export interface ToastInput {
  title: string
  description?: string
  variant?: ToastVariant
  /** Duração em ms (padrão 6000). */
  duration?: number
}

interface ToastItem extends ToastInput {
  id: number
  open: boolean
}

interface ToastApi {
  toast: (input: ToastInput) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const toastVariants = cva(
  'pointer-events-auto relative flex w-full items-start gap-3 rounded-lg border bg-surface p-4 pr-10 text-sm text-foreground shadow-toast data-[state=open]:animate-slide-in-right',
  {
    variants: {
      variant: {
        info: 'border-line',
        success: 'border-success/60',
        error: 'border-danger/70',
      },
    },
    defaultVariants: { variant: 'info' },
  },
)

const ICONS = { info: Info, success: CircleCheck, error: CircleAlert } as const

/**
 * Avisos acessíveis (Radix Toast): cada aviso é anunciado numa região `aria-live` (educada para
 * info/sucesso, assertiva para erro) e pode ser dispensado por teclado (F8 foca a região, Esc fecha).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const toast = useCallback((input: ToastInput) => {
    const id = nextId.current++
    setItems((current) => [...current.slice(-3), { ...input, id, open: true }])
  }, [])

  const api = useMemo<ToastApi>(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={api}>
      <ToastPrimitive.Provider swipeDirection="right" label="Avisos">
        {children}
        {items.map((item) => {
          const variant = item.variant ?? 'info'
          const Icon = ICONS[variant]
          return (
            <ToastPrimitive.Root
              key={item.id}
              open={item.open}
              type={variant === 'error' ? 'foreground' : 'background'}
              duration={item.duration ?? 6000}
              onOpenChange={(open) => {
                if (!open) setItems((current) => current.filter((t) => t.id !== item.id))
              }}
              className={cn(toastVariants({ variant }))}
            >
              <Icon
                aria-hidden="true"
                className={cn('mt-0.5 size-5 shrink-0', variant === 'error' ? 'text-danger' : variant === 'success' ? 'text-success' : 'text-accent')}
              />
              <div className="flex flex-col gap-1">
                <ToastPrimitive.Title className="font-bold">{item.title}</ToastPrimitive.Title>
                {item.description ? (
                  <ToastPrimitive.Description className="text-muted">{item.description}</ToastPrimitive.Description>
                ) : null}
              </div>
              <ToastPrimitive.Close
                aria-label="Fechar aviso"
                className="absolute top-3 right-3 cursor-pointer rounded-sm p-1 text-accent hover:bg-background"
              >
                <X className="size-4" aria-hidden="true" />
              </ToastPrimitive.Close>
            </ToastPrimitive.Root>
          )
        })}
        <ToastPrimitive.Viewport className="fixed right-4 bottom-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>')
  return ctx
}
