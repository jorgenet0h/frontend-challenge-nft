import { MailCheck } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { Order } from '@/domain/schemas'
import { OrderLines, OrderTotals } from './order-lines'
import { NETWORK_NAMES, formatReceiptDate, shortHash } from './receipt-format'

/**
 * Recibo (Confirmação de pedido): renderiza SOMENTE o snapshot `order.receipt` (itens, taxas, total,
 * transação e carteira). Nunca consulta carrinho nem catálogo. Só deve ser montado para `confirmed`.
 */
export function ReceiptDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const r = order.receipt
  const names = NETWORK_NAMES[r.network]
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="recibo-desc" closeLabel="Fechar recibo" className="max-w-[578px] gap-0 p-0">
        <div className="flex flex-col items-center gap-4 px-6 pt-10 pb-6 text-center">
          <MailCheck aria-hidden="true" className="size-16 text-primary" strokeWidth={1.5} />
          <DialogTitle className="text-base font-bold text-muted lg:text-lg">Seus NFTs agora estão na sua carteira</DialogTitle>
          <DialogDescription id="recibo-desc" className="sr-only">
            Recibo do pedido {order.id}, confirmado na simulação.
          </DialogDescription>
        </div>
        <dl
          aria-label="Resumo da transação"
          className="grid grid-cols-2 gap-y-3 border-y border-primary px-6 py-4 text-sm md:grid-cols-4 md:gap-y-0 md:divide-x md:divide-line md:[&>div]:px-4 md:[&>div:first-child]:pl-0"
        >
          <div>
            <dt className="font-bold text-muted">ID da transação</dt>
            <dd className="text-muted" title={r.txHash} data-testid="receipt-tx">
              {shortHash(r.txHash)}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Data</dt>
            <dd className="text-muted">{formatReceiptDate(order.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-muted">Total</dt>
            <dd className="text-muted">{r.totalEth} ETH</dd>
          </div>
          <div>
            <dt className="font-bold text-muted">Carteira</dt>
            <dd className="text-muted">{r.wallet.label}</dd>
          </div>
        </dl>
        <div className="flex flex-col gap-4 px-6 py-6 sm:px-12">
          <h3 className="text-base font-bold">Detalhes da transação</h3>
          <OrderLines items={r.items} tone="plain" label="NFTs do pedido" />
          <OrderTotals totals={r} testId="receipt-total" />
          <p className="text-center text-sm text-muted">
            Transação confirmada na {names.chain} (simulada). A propriedade foi transferida para sua carteira conectada e
            registrada na rede.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild>
              <a href={r.explorerUrl} target="_blank" rel="noopener noreferrer">
                Ver no {names.explorer}
                <span className="sr-only"> (link de exploração simulado, abre em nova aba)</span>
              </a>
            </Button>
            <Button asChild variant="outline">
              <Link to="/">Continuar explorando</Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
