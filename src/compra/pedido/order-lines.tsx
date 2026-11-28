import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface LineData {
  nftId: string
  editionId: string
  name: string
  editionLabel: string
  image: string
  quantity: number
  lineTotalEth: string
  issue?: string | null
}

/** Linhas de itens (cotação ou recibo): só apresenta o que recebeu, sem calcular nada. */
export function OrderLines({ items, tone = 'surface', label }: { items: LineData[]; tone?: 'surface' | 'plain'; label: string }) {
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {items.map((item) => (
        <li
          key={`${item.nftId}:${item.editionId}`}
          className={cn('flex h-[70px] items-center gap-2.5 overflow-hidden rounded-md', tone === 'surface' && 'bg-surface pr-4')}
        >
          <img src={item.image} alt="" className="size-[70px] shrink-0 rounded-md object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{item.name}</p>
            <p className="truncate text-xs text-muted">
              Edição: {item.editionLabel}
              {item.issue ? <span className="ml-2 font-bold text-danger">Indisponível</span> : null}
            </p>
          </div>
          {/* em telas estreitas (ex.: zoom de 400%) quantidade e total empilham, para o valor não ser cortado */}
          <div className="flex shrink-0 flex-col items-end sm:flex-row sm:items-center sm:gap-2.5">
            <span className="text-xs text-muted sm:text-sm">(x {item.quantity})</span>
            <span className="text-right text-base font-bold whitespace-nowrap text-accent sm:min-w-[80px]">{item.lineTotalEth} ETH</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

interface TotalsData {
  subtotalEth: string
  discountEth: string
  couponCode: string | null
  networkFeeEth: string
  totalEth: string
}

export function OrderTotals({ totals, extra, testId }: { totals: TotalsData; extra?: ReactNode; testId?: string }) {
  const row = 'flex items-baseline justify-between gap-4'
  return (
    <dl className="space-y-1 text-sm lg:text-base">
      <div className={row}>
        <dt>Subtotal</dt>
        <dd>{totals.subtotalEth} ETH</dd>
      </div>
      <div className={row}>
        <dt>{totals.couponCode ? `Desconto (${totals.couponCode})` : 'Desconto do lançamento'}</dt>
        <dd className="whitespace-nowrap">(-) {totals.discountEth} ETH</dd>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <dt>Taxa de rede</dt>
        <dd>{totals.networkFeeEth} ETH</dd>
        {extra ? <dd className="basis-full text-right text-xs text-accent">{extra}</dd> : null}
      </div>
      <div className={cn(row, 'border-t border-line/60 pt-3 font-bold')}>
        <dt>Total</dt>
        <dd className="text-lg text-accent" data-testid={testId}>
          {totals.totalEth} ETH
        </dd>
      </div>
    </dl>
  )
}
