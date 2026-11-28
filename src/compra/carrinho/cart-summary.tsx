import { useId, useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { isApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Quote } from '@/domain/schemas'
import { cn } from '@/lib/utils'

function errorMessage(error: unknown): string | null {
  if (!error) return null
  if (isApiError(error)) return error.fields?.couponCode ?? error.message
  return error instanceof Error ? error.message : 'Não foi possível aplicar o cupom.'
}

function CouponForm({
  couponCode,
  pending,
  error,
  disabled,
  onApply,
  onRemove,
  onEdit,
}: {
  couponCode: string | null
  pending: boolean
  error: unknown
  disabled: boolean
  onApply: (code: string) => void
  onRemove: () => void
  onEdit: () => void
}) {
  const id = useId()
  const [code, setCode] = useState('')
  const message = errorMessage(error)
  const errorId = `${id}-erro`

  if (couponCode) {
    return (
      <div className="flex h-[50px] items-center justify-between gap-3 rounded-full border border-line px-4 text-sm lg:h-10 lg:rounded-md">
        <span>
          Cupom <strong className="text-accent">{couponCode}</strong> aplicado
        </span>
        <Button variant="link" size="sm" className="h-auto p-0" disabled={disabled} onClick={onRemove}>
          Remover cupom
        </Button>
      </div>
    )
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (disabled) return
    onApply(code)
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex h-[50px] overflow-hidden rounded-full border border-line lg:h-10 lg:rounded-md">
        <label htmlFor={id} className="sr-only">
          Código promocional
        </label>
        <Input
          id={id}
          value={code}
          onChange={(e) => {
            setCode(e.target.value)
            if (error) onEdit()
          }}
          placeholder="Digite o código promocional..."
          autoComplete="off"
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? errorId : undefined}
          className="h-full rounded-none border-0 bg-surface px-4 text-sm placeholder:text-muted/60 lg:text-xs"
        />
        <Button type="submit" disabled={disabled || pending} className="h-full rounded-none px-6 font-bold lg:w-[102px] lg:px-0">
          Aplicar
        </Button>
      </div>
      {message ? (
        <p id={errorId} role="alert" className="mt-2 text-sm text-danger">
          {message}
        </p>
      ) : null}
    </form>
  )
}

export interface SummaryProps {
  quote: Quote
  /** Cotação anterior exibida enquanto a nova carrega. */
  stale: boolean
  couponCode: string | null
  couponPending: boolean
  couponError: unknown
  busy: boolean
  onApplyCoupon: (code: string) => void
  onRemoveCoupon: () => void
  onClearCouponError: () => void
  onCheckout: () => void
  blockedReason: string | null
}

/** Resumo: todos os valores vêm da cotação (`quote`); nada é somado nem calculado aqui. */
export function CartSummary(p: SummaryProps) {
  const row = 'flex items-baseline justify-between gap-4'
  return (
    <div aria-busy={p.stale} className={cn('transition-opacity', p.stale && 'opacity-60')}>
      <h2 className="mb-4 hidden h-10 items-center border-b border-line/60 text-lg font-bold lg:flex">Resumo da carteira</h2>
      <p className="mb-3 hidden text-sm font-bold lg:block">Código promocional</p>
      <CouponForm
        couponCode={p.couponCode}
        pending={p.couponPending}
        error={p.couponError}
        disabled={p.busy}
        onApply={p.onApplyCoupon}
        onRemove={p.onRemoveCoupon}
        onEdit={p.onClearCouponError}
      />
      <dl className="mt-6 space-y-2 text-sm lg:space-y-1 lg:text-base">
        <div className={row}>
          <dt>Subtotal</dt>
          <dd className="lg:text-lg">{p.quote.subtotalEth} ETH</dd>
        </div>
        <div className={row}>
          <dt className="whitespace-nowrap">{p.quote.couponCode ? `Desconto (${p.quote.couponCode})` : 'Desconto do lançamento'}</dt>
          <dd className="whitespace-nowrap">(-) {p.quote.discountEth} ETH</dd>
        </div>
        <div>
          <div className={row}>
            <dt>Taxa de rede</dt>
            <dd className="lg:text-lg">{p.quote.networkFeeEth} ETH</dd>
          </div>
          <p className="text-right text-xs text-accent">Taxa estimada</p>
        </div>
        <div className={cn(row, "pt-2 font-bold lg:pt-3")}>
          <dt>Total</dt>
          <dd className="text-lg text-accent" data-testid="cart-total">
            {p.quote.totalEth} ETH
          </dd>
        </div>
      </dl>
      <Button
        className="mt-6 h-[60px] w-full rounded-full text-base font-bold lg:h-[41px] lg:rounded-md lg:text-sm"
        disabled={p.busy || Boolean(p.blockedReason)}
        aria-describedby={p.blockedReason ? 'cart-blocked' : undefined}
        onClick={p.onCheckout}
      >
        Finalizar compra
      </Button>
      {p.blockedReason ? (
        <p id="cart-blocked" className="mt-2 text-center text-sm text-danger">
          {p.blockedReason}
        </p>
      ) : null}
      <Button asChild variant="link" className="mt-3 w-full">
        <Link to="/">Continuar explorando</Link>
      </Button>
    </div>
  )
}
