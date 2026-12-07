import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { describeQuoteChange } from '@/compra/carrinho/cart-notices'
import { OrderLines, OrderTotals } from '@/compra/pedido/order-lines'
import type { Network, Quote } from '@/domain/schemas'
import type { SubmitFailure } from './use-submit-order'
import { NETWORK_LABELS, shortAddress } from './wallet-format'

export interface ReviewData {
  collector: { name: string; email: string }
  wallet: { label: string; address: string }
  providerLabel: string
  network: Network
}

/**
 * "Revisar pedido": mostra a cotação ATUAL. Se ela difere da que o usuário revisou (quoteId), o envio
 * é trocado por "Confirmar novo valor"; itens indisponíveis bloqueiam o envio.
 */
export function ReviewDialog({
  data,
  quote,
  reviewed,
  failure,
  pending,
  onCancel,
  onSend,
}: {
  data: ReviewData
  quote: Quote
  reviewed: Quote
  failure: SubmitFailure | null
  pending: boolean
  onCancel: () => void
  onSend: (changed: boolean) => void
}) {
  const changed = quote.quoteId !== reviewed.quoteId
  const unavailable = !quote.valid
  const changes = changed ? describeQuoteChange(reviewed, quote) : []
  const showFailure = failure && failure.kind !== 'quote-changed' && failure.kind !== 'unavailable'

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onCancel()}>
      <DialogContent aria-describedby="revisao-desc" className="max-w-[560px] gap-5 p-6 sm:p-8">
        <div className="flex flex-col gap-1 text-center">
          <DialogTitle>Revisar pedido</DialogTitle>
          <DialogDescription id="revisao-desc">Confira os dados antes de enviar. Nada é cobrado até a confirmação.</DialogDescription>
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted">Colecionador</dt>
          <dd>
            {data.collector.name} · {data.collector.email}
          </dd>
          <dt className="text-muted">Carteira</dt>
          <dd>
            {data.wallet.label} ({shortAddress(data.wallet.address)}) via {data.providerLabel}
          </dd>
          <dt className="text-muted">Rede</dt>
          <dd>{NETWORK_LABELS[data.network]}</dd>
        </dl>

        {unavailable ? (
          <div role="alert" className="rounded-md border border-danger/60 px-4 py-3 text-sm text-danger">
            <p className="font-bold">Alguns itens não estão mais disponíveis.</p>
            <p>Seus itens foram mantidos. Ajuste ou remova os indisponíveis no carrinho para continuar.</p>
            <Button asChild variant="link" className="h-auto p-0">
              <Link to="/cart">Voltar ao carrinho</Link>
            </Button>
          </div>
        ) : changed ? (
          <div role="alert" className="rounded-md border border-accent/70 px-4 py-3 text-sm">
            <p className="font-bold text-accent">Os valores mudaram. Revise e confirme o novo valor.</p>
            <ul className="mt-1 list-disc pl-5">
              {changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="mt-1">
              Total anterior: {reviewed.totalEth} ETH. Novo total: <strong>{quote.totalEth} ETH</strong>.
            </p>
          </div>
        ) : null}

        <OrderLines items={quote.items} label="Itens do pedido" />
        <OrderTotals totals={quote} testId="review-total" />

        {showFailure ? (
          <p role="alert" className="rounded-md border border-danger/60 px-4 py-3 text-sm text-danger">
            {failure.message}
          </p>
        ) : null}

        <DialogFooter className="sm:justify-between">
          <Button variant="outline" disabled={pending} onClick={onCancel}>
            Voltar e editar
          </Button>
          <Button disabled={pending || unavailable} onClick={() => onSend(changed && !unavailable)}>
            {pending ? 'Enviando…' : changed && !unavailable ? 'Confirmar novo valor' : showFailure && failure.kind === 'timeout' ? 'Tentar novamente' : 'Enviar pedido'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
