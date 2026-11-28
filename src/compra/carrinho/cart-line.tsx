import { Minus, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { CartItem, Quote } from '@/domain/schemas'
import { cn } from '@/lib/utils'
import { ROW_CLASS } from './layout-classes'

type QuoteItem = Quote['items'][number]

/** Texto do problema (sempre texto, nunca só cor). */
function issueText(item: QuoteItem): string | null {
  if (item.issue === 'SOLD_OUT') return 'Indisponível'
  if (item.issue === 'INSUFFICIENT_STOCK') return `Indisponível nesta quantidade (restam ${item.available})`
  if (item.issue === 'LIMIT_EXCEEDED') return `Acima do limite de ${item.maxPerOrder} por pedido`
  return null
}

const round = 'size-7 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover lg:size-6'

export function CartLine({
  item,
  detail,
  busy,
  onQuantity,
  onRemove,
}: {
  item: CartItem
  detail: QuoteItem
  busy: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
}) {
  const problem = issueText(detail)
  const max = Math.max(0, Math.min(detail.maxPerOrder, detail.available))
  return (
    <li aria-label={detail.name} className={cn(ROW_CLASS, problem && 'ring-1 ring-danger/70')}>
      <img src={detail.image} alt="" className="size-[100px] object-cover lg:size-[70px]" />
      <div className="min-w-0 py-2">
        <p className="line-clamp-2 text-sm font-bold lg:truncate lg:text-base">{detail.name}</p>
        <p className="mt-1 text-sm text-muted">Edição: {detail.editionLabel}</p>
        {problem ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-danger">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            {problem}
          </p>
        ) : null}
        <p className="mt-2 text-lg font-bold text-accent lg:hidden"><span className="sr-only">Total da linha </span>{detail.lineTotalEth} ETH</p>
      </div>
      <p className="hidden text-base font-bold text-accent lg:block">
        <span className="sr-only">Preço unitário </span>
        {detail.unitPriceEth} ETH
      </p>
      <div className="flex flex-col items-end gap-2 pr-2 lg:contents">
        <div role="group" aria-label={`Quantidade de ${detail.name}`} className="flex items-center gap-2 lg:gap-4">
          <Button
            size="icon-sm"
            className={round}
            aria-label={`Diminuir quantidade de ${detail.name}`}
            disabled={busy || item.quantity <= 1}
            onClick={() => onQuantity(item.quantity - 1)}
          >
            <Minus aria-hidden="true" className="size-4" />
          </Button>
          <span className="min-w-4 text-center text-base" aria-label="Quantidade">
            {item.quantity}
          </span>
          <Button
            size="icon-sm"
            className={round}
            aria-label={`Aumentar quantidade de ${detail.name}`}
            disabled={busy || item.quantity >= max}
            onClick={() => onQuantity(item.quantity + 1)}
          >
            <Plus aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <p className="hidden text-base font-bold text-accent lg:block">
          <span className="sr-only">Total da linha </span>
          {detail.lineTotalEth} ETH
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-accent lg:justify-self-center"
          aria-label={`Remover ${detail.name} do carrinho`}
          disabled={busy}
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </li>
  )
}
