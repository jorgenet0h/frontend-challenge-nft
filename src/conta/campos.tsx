import { useState, type ComponentProps, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export const inputClass = 'h-10 rounded-sm border-line bg-transparent px-4'

interface CampoProps {
  id: string
  label: string
  required?: boolean
  error?: string
  hint?: string
  className?: string
  children: (a: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode
}

/** Rótulo visível + controle + dica + erro associado por `aria-describedby`. */
export function Campo({ id, label, required, error, hint, className, children }: CampoProps) {
  const errorId = `${id}-erro`
  const hintId = `${id}-dica`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <Label htmlFor={id} required={required} className="text-[15px]">
        {label}
      </Label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Campo de texto simples dentro de `Campo`. */
export function CampoTexto({
  id,
  label,
  required,
  error,
  hint,
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'id'> & { id: string; label: string; error?: string; hint?: string }) {
  return (
    <Campo id={id} label={label} required={required} error={error} hint={hint} className={className}>
      {({ id: inputId, describedBy, invalid }) => (
        <Input
          id={inputId}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={inputClass}
          {...props}
        />
      )}
    </Campo>
  )
}

/** Campo de senha com mostrar/ocultar. */
export function CampoSenha({
  id,
  label,
  error,
  ...props
}: Omit<ComponentProps<'input'>, 'id' | 'type'> & { id: string; label: string; error?: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <Campo id={id} label={label} error={error}>
      {({ id: inputId, describedBy, invalid }) => (
        <div className="relative">
          <Input
            id={inputId}
            type={visible ? 'text' : 'password'}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(inputClass, 'pr-12')}
            {...props}
          />
          <button
            type="button"
            aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
            className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-line hover:text-accent"
          >
            {visible ? <Eye className="size-5" aria-hidden="true" /> : <EyeOff className="size-5" aria-hidden="true" />}
          </button>
        </div>
      )}
    </Campo>
  )
}

/** Nome ENS: sufixo ".eth" fixo à esquerda (como no Figma) e a parte editável à direita. */
export function CampoEns({
  id,
  label = 'Nome ENS',
  error,
  ...props
}: Omit<ComponentProps<'input'>, 'id'> & { id: string; label?: string; error?: string }) {
  return (
    <Campo id={id} label={label} error={error}>
      {({ id: inputId, describedBy, invalid }) => (
        <div className="flex gap-2">
          <span
            aria-hidden="true"
            className="flex h-10 w-[78px] shrink-0 items-center rounded-sm border border-line px-3 text-sm text-foreground"
          >
            .eth
          </span>
          <Input
            id={inputId}
            autoComplete="off"
            placeholder="nome (opcional)"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={inputClass}
            {...props}
          />
        </div>
      )}
    </Campo>
  )
}

export function MensagemErro({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-danger/60 p-4 text-sm text-danger">
      <p>{children}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-2 cursor-pointer text-accent underline underline-offset-4">
          Tentar novamente
        </button>
      ) : null}
    </div>
  )
}
