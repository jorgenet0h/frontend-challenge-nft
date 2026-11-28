import { useEffect, useRef, type ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { isApiError } from '@/api/errors'
import { useCurrentUser } from '@/api/session-store'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { checkoutStorage } from '@/compra/checkout/checkout-storage'
import { ReceiptDialog } from './receipt'
import { isTerminal, useOrder, useRefreshAfterSettlement } from './use-order'

function Card({ children }: { children: ReactNode }) {
  return <div className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-4 rounded-lg bg-surface px-6 py-14 text-center">{children}</div>
}

/**
 * Pedido (`/order/$id`): pendente (aguardando, `aria-live`), recusado (retentar) ou confirmado
 * (recibo). O `orderId` pendente guardado serve à recuperação após refresh e é liberado ao
 * observar o estado terminal.
 */
export function OrderPage({ id }: { id: string }) {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const query = useOrder(id)
  const refresh = useRefreshAfterSettlement()
  const handled = useRef<string | null>(null)
  const order = query.data

  useEffect(() => {
    if (!order || !user || !isTerminal(order) || handled.current === `${order.id}:${order.status}`) return
    handled.current = `${order.id}:${order.status}`
    if (checkoutStorage.getPendingOrderId(user.id) === order.id) checkoutStorage.clearPendingOrderId(user.id)
    refresh()
  }, [order, user, refresh])

  let body
  if (query.isError && !order) {
    const gone = isApiError(query.error) && (query.error.code === 'ORDER_NOT_FOUND' || query.error.code === 'FORBIDDEN')
    body = (
      <Card>
        <div role="alert" className="contents">
          <h2 className="text-lg font-bold">{gone ? 'Pedido não encontrado' : 'Não foi possível carregar o pedido'}</h2>
          <p className="max-w-md text-sm text-muted">
            {gone ? 'Este pedido não existe ou não pertence à sua conta.' : 'Tente novamente em instantes.'}
          </p>
        </div>
        {gone ? (
          <Button asChild>
            <Link to="/">Voltar ao início</Link>
          </Button>
        ) : (
          <Button onClick={() => void query.refetch()}>Tentar novamente</Button>
        )}
      </Card>
    )
  } else if (!order) {
    body = (
      <Card>
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-72" />
      </Card>
    )
  } else if (order.status === 'pending') {
    body = (
      <Card>
        <Loader2 aria-hidden="true" className="size-10 animate-spin text-primary motion-reduce:animate-none" />
        <div role="status" aria-live="polite" className="contents">
          <h2 className="text-lg font-bold">Aguardando confirmação</h2>
          <p className="max-w-md text-sm text-muted">
            Seu pedido {order.id} foi enviado e está sendo processado na rede. Você pode atualizar a página: ele será
            recuperado.
          </p>
        </div>
      </Card>
    )
  } else if (order.status === 'declined') {
    body = (
      <Card>
        <div role="alert" className="contents">
          <h2 className="text-lg font-bold text-danger">Pagamento recusado</h2>
          <p className="max-w-md text-sm text-muted">
            {order.declineReason ?? 'A carteira recusou a transação.'} Nenhuma cobrança foi feita e seus itens continuam no
            carrinho.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link to="/checkout">Tentar novamente</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/cart">Voltar ao carrinho</Link>
          </Button>
        </div>
      </Card>
    )
  } else {
    body = (
      <Card>
        <h2 className="text-lg font-bold">Pedido confirmado</h2>
        <p className="text-sm text-muted">O recibo do pedido {order.id} está aberto.</p>
        <Button asChild variant="outline">
          <Link to="/">Explorar NFTs</Link>
        </Button>
      </Card>
    )
  }

  return (
    <Container className="pt-6 pb-24">
      <h1 className="text-center text-xl font-bold">Pedido</h1>
      {body}
      {order && order.status === 'confirmed' ? <ReceiptDialog order={order} onClose={() => void navigate({ to: '/' })} /> : null}
    </Container>
  )
}
