import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { listNfts } from '@/api/endpoints'
import { isApiError } from '@/api/errors'
import { useCurrentUser } from '@/api/session-store'
import { useAuthModal } from '@/auth/use-auth-modal'
import { NftCard, NftCardSkeleton } from '@/catalogo/nft-card'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { useCart } from '@/hooks/use-cart'
import { queryKeys } from '@/lib/query-keys'
import { CartLine } from './cart-line'
import { cartNotices, useCartChangeNotice } from './cart-notices'
import { CartRowSkeleton, CartSkeleton } from './cart-skeleton'
import { CartSummary } from './cart-summary'
import { LIST_CLASS, PAGE_GRID, SUMMARY_CLASS } from './layout-classes'
import { useCartActions } from './use-cart-actions'
import { useCartQuote } from './use-cart-quote'

function EmptyState() {
  return (
    <div className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-3 rounded-lg bg-surface px-6 py-16 text-center">
      <h2 className="text-lg font-bold">Seu carrinho está vazio</h2>
      <p className="max-w-md text-sm text-muted">Explore o catálogo e adicione NFTs para finalizar sua compra.</p>
      <Button asChild>
        <Link to="/">Explorar NFTs</Link>
      </Button>
    </div>
  )
}

function ErrorState({ error, onRetry, onRemoveCoupon }: { error: unknown; onRetry: () => void; onRemoveCoupon?: () => void }) {
  const couponProblem = isApiError(error) && (error.code === 'COUPON_INVALID' || error.code === 'COUPON_EXPIRED')
  return (
    <div role="alert" className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-3 rounded-lg bg-surface px-6 py-16 text-center">
      <h2 className="text-lg font-bold">Não foi possível carregar o carrinho</h2>
      <p className="max-w-md text-sm text-muted">{isApiError(error) ? error.message : 'Tente novamente em instantes.'}</p>
      {couponProblem && onRemoveCoupon ? <Button onClick={onRemoveCoupon}>Remover cupom</Button> : <Button onClick={onRetry}>Tentar novamente</Button>}
    </div>
  )
}

function Notices({ notices }: { notices: { id: number; message: string }[] }) {
  return (
    <section role="status" aria-label="Avisos do carrinho" className={notices.length ? 'mt-4 space-y-2' : undefined}>
      {notices.map((n) => (
        <div key={n.id} className="flex items-start justify-between gap-3 rounded-md border border-accent/60 bg-surface px-4 py-3 text-sm">
          <p>{n.message}</p>
          <Button variant="ghost" size="icon-sm" aria-label="Dispensar aviso" onClick={() => cartNotices.dismiss(n.id)}>
            <X aria-hidden="true" className="size-4" />
          </Button>
        </div>
      ))}
    </section>
  )
}

function AlsoViewed() {
  const params = { pageSize: 5 } as const
  const query = useQuery({ queryKey: queryKeys.nfts.list(params), queryFn: ({ signal }) => listNfts(params, { signal }) })
  if (query.isError) return null
  return (
    <section aria-labelledby="tambem-viram" className="mt-16 lg:mt-24">
      <h2 id="tambem-viram" className="border-b border-line/60 pb-2 text-lg font-bold text-accent">
        Colecionadores também viram
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
        {query.isPending ? Array.from({ length: 5 }, (_, i) => <NftCardSkeleton key={i} />) : query.data.items.map((nft) => <NftCard key={nft.id} nft={nft} />)}
      </ul>
    </section>
  )
}

/** Tela Carrinho (`/cart`). A cotação (`/quote`) é a única fonte do resumo. */
export function CartPage() {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const { openLogin } = useAuthModal()
  const cart = useCart()
  const quoteQuery = useCartQuote(cart.items, cart.couponCode)
  const [announcement, setAnnouncement] = useState('')
  const actions = useCartActions(setAnnouncement)
  const notices = useCartChangeNotice(quoteQuery.data, quoteQuery.isPlaceholderData)
  const quote = quoteQuery.data

  let body
  if (user && cart.query.isError) {
    body = <ErrorState error={cart.query.error} onRetry={() => void cart.query.refetch()} />
  } else if (user && cart.isPending) {
    body = <CartSkeleton />
  } else if (cart.items.length === 0) {
    body = <EmptyState />
  } else if (quoteQuery.isError) {
    body = <ErrorState error={quoteQuery.error} onRetry={() => void quoteQuery.refetch()} onRemoveCoupon={() => actions.dropCoupon.mutate()} />
  } else if (!quote) {
    body = <CartSkeleton rows={cart.items.length} />
  } else {
    body = (
      <div className={PAGE_GRID}>
        <section aria-labelledby="cart-itens">
          <h2 id="cart-itens" className="sr-only">
            Itens do carrinho
          </h2>
          <div
            aria-hidden="true"
            className="hidden h-10 grid-cols-[70px_241px_138px_136px_153px_1fr] items-center border-b border-line/60 text-base font-bold lg:grid"
          >
            <span className="col-span-2">NFTs</span>
            <span>Preço</span>
            <span>Quantidade</span>
            <span>Total</span>
          </div>
          <ul className={LIST_CLASS}>
            {cart.items.map((item) => {
              const key = `${item.nftId}:${item.editionId}`
              const detail = quote.items.find((q) => q.nftId === item.nftId && q.editionId === item.editionId)
              if (!detail) return <CartRowSkeleton key={key} />
              const ref = { nftId: item.nftId, editionId: item.editionId, name: detail.name }
              return (
                <CartLine
                  key={key}
                  item={item}
                  detail={detail}
                  busy={actions.busy}
                  onQuantity={(quantity) => actions.setQuantity.mutate({ ...ref, quantity })}
                  onRemove={() => actions.remove.mutate(ref)}
                />
              )
            })}
          </ul>
        </section>
        <aside aria-label="Resumo do pedido" className={SUMMARY_CLASS}>
          <CartSummary
            quote={quote}
            stale={quoteQuery.isPlaceholderData || quoteQuery.isFetching}
            couponCode={cart.couponCode}
            couponPending={actions.applyCoupon.isPending}
            couponError={actions.applyCoupon.error}
            busy={actions.busy}
            onApplyCoupon={(code) => actions.applyCoupon.mutate(code)}
            onRemoveCoupon={() => actions.dropCoupon.mutate()}
            onClearCouponError={() => actions.applyCoupon.reset()}
            blockedReason={quote.valid ? null : 'Há itens indisponíveis. Ajuste ou remova-os para finalizar.'}
            onCheckout={() => {
              if (user) void navigate({ to: '/checkout' })
              else openLogin('/checkout')
            }}
          />
        </aside>
      </div>
    )
  }

  return (
    <Container className="pt-6 pb-16">
      <nav aria-label="Trilha de navegação" className="hidden text-sm font-bold lg:block">
        <Link to="/" className="hover:text-accent">
          Início
        </Link>
        {' / '}
        <Link to="/" className="hover:text-accent">
          Mercado
        </Link>
        {' / '}
        <span aria-current="page">Carrinho</span>
      </nav>
      <h1 className="text-center text-xl font-bold lg:sr-only">Carrinho de NFTs</h1>
      <p role="status" aria-label="Atualizações do carrinho" className="sr-only">
        {announcement}
      </p>
      <Notices notices={notices} />
      {body}
      <AlsoViewed />
    </Container>
  )
}
