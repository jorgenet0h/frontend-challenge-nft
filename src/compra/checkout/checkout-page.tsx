import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getWallets } from '@/api/endpoints'
import { useCurrentUser } from '@/api/session-store'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useCartChangeNotice } from '@/compra/carrinho/cart-notices'
import { CartNoticesPanel } from '@/compra/carrinho/cart-notices-panel'
import { useCartQuote } from '@/compra/carrinho/use-cart-quote'
import { OrderLines, OrderTotals } from '@/compra/pedido/order-lines'
import { useCart } from '@/hooks/use-cart'
import type { CartItem, CreateOrderInput, Network, Quote, User } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'
import { checkoutStorage } from './checkout-storage'
import { CollectorForm } from './collector-form'
import { ReviewDialog, type ReviewData } from './review-dialog'
import { checkoutFormSchema, type CheckoutFormInput, type CheckoutFormValues } from './schemas'
import { useSubmitOrder } from './use-submit-order'
import { WALLET_PROVIDERS, useWalletConnection, type WalletProviderId } from './use-wallet-connection'
import { ConnectionPanel, WalletPicker } from './wallet-section'

/** Mantém o último valor conhecido enquanto o valor vivo estiver ausente (ex.: sessão expirada). */
function useLastKnown<T>(live: T | undefined): T | undefined {
  const [last, setLast] = useState(live)
  if (live !== undefined && live !== last) setLast(live)
  return live ?? last
}

function EmptyCart() {
  return (
    <div className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-3 rounded-lg bg-surface px-6 py-16 text-center">
      <h2 className="text-lg font-bold">Seu carrinho está vazio</h2>
      <p className="max-w-md text-sm text-muted">Adicione NFTs ao carrinho para finalizar uma compra.</p>
      <Button asChild>
        <Link to="/">Explorar NFTs</Link>
      </Button>
    </div>
  )
}

/**
 * Pagamento (`/checkout`). Tudo que é dinheiro vem da cotação (`useCartQuote`, com a rede escolhida);
 * o envio usa o `quoteId` EXIBIDO. Durante sessão expirada o conteúdo é mantido (o modal de login abre
 * por cima) para que formulário, carteira e tentativa sejam retomados após novo login.
 */
export function CheckoutPage() {
  const user = useCurrentUser()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Congela o último contexto conhecido enquanto a sessão está expirada.
  const lastUser = useLastKnown<User>(user ?? undefined)
  const cart = useCart()
  const liveCart = useMemo(
    () => (user && !cart.isPending ? { items: cart.items, couponCode: cart.couponCode } : undefined),
    [user, cart.isPending, cart.items, cart.couponCode],
  )
  const knownCart = useLastKnown<{ items: CartItem[]; couponCode: string | null }>(liveCart)
  const items = user ? cart.items : (knownCart?.items ?? [])
  const couponCode = user ? cart.couponCode : (knownCart?.couponCode ?? null)

  // Recuperação: pedido pendente guardado => volta ao acompanhamento do mesmo pedido (sem duplicar).
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    const pendingId = checkoutStorage.getPendingOrderId(userId)
    if (pendingId) void navigate({ to: '/order/$id', params: { id: pendingId }, replace: true })
  }, [userId, navigate])

  const walletsQuery = useQuery({
    queryKey: queryKeys.wallets(user?.id ?? 'anon'),
    queryFn: ({ signal }) => getWallets({ signal }),
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
  })
  const wallets = walletsQuery.data?.wallets ?? []
  const [chosenWalletId, setChosenWalletId] = useState<string | null>(null)
  const [chosenNetwork, setChosenNetwork] = useState<Network | null>(null)
  const [providerId, setProviderId] = useState<WalletProviderId>('metamask')
  const wallet = wallets.find((w) => w.id === chosenWalletId) ?? wallets[0] ?? null
  const network: Network = chosenNetwork ?? wallet?.network ?? 'ethereum'
  const connection = useWalletConnection(wallet?.id ?? null, providerId)

  const quoteQuery = useCartQuote(items, couponCode, network)
  const quote = quoteQuery.data
  const quoteStale = quoteQuery.isPlaceholderData || quoteQuery.isFetching
  const notices = useCartChangeNotice(quote, quoteQuery.isPlaceholderData)

  const form = useForm<CheckoutFormInput, unknown, CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      displayName: lastUser?.displayName ?? '',
      username: lastUser?.username ?? '',
      email: lastUser?.email ?? '',
      note: '',
    },
  })

  const [review, setReview] = useState<{ data: ReviewData; reviewed: Quote } | null>(null)
  const submitter = useSubmitOrder(user?.id ?? null, (order) => {
    setReview(null)
    void navigate({ to: '/order/$id', params: { id: order.id }, replace: true })
  })
  const { failure } = submitter
  // Sessão expirada: a revisão fecha; formulário, carteira e a chave da tentativa ficam para a retomada.
  const reviewOpen = review !== null && failure?.kind !== 'session'
  const failureError = submitter.mutation.error

  // Revalidação: a cotação devolvida pela API substitui a exibida (nunca se envia a desatualizada).
  useEffect(() => {
    if (!failure) return
    if ((failure.kind === 'quote-changed' || failure.kind === 'unavailable') && user) {
      const key = queryKeys.quote(user.id, { items, couponCode, network })
      if (failure.quote) queryClient.setQueryData(key, failure.quote)
      else void queryClient.invalidateQueries({ queryKey: key })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failureError])

  function buildInput(values: { name: string; email: string }, current: Quote): CreateOrderInput {
    return {
      items,
      couponCode,
      network,
      walletId: wallet?.id ?? '',
      quoteId: current.quoteId,
      collector: values,
    }
  }

  function openReview(values: CheckoutFormValues) {
    if (!quote || !wallet) return
    submitter.reset()
    setReview({
      reviewed: quote,
      data: {
        collector: { name: values.displayName, email: values.email },
        wallet: { label: wallet.label, address: wallet.address },
        providerLabel: WALLET_PROVIDERS.find((p) => p.id === providerId)!.label,
        network,
      },
    })
  }

  let blocked: string | null = null
  if (user && walletsQuery.isPending) blocked = 'Carregando carteiras…'
  else if (!wallet) blocked = 'Cadastre uma carteira para continuar.'
  else if (!connection.isConnected) blocked = 'Conecte a carteira para continuar.'
  else if (!quote || quoteStale) blocked = 'Atualizando o resumo…'
  else if (!quote.valid) blocked = 'Há itens indisponíveis. Ajuste ou remova-os no carrinho.'

  const providerLabel = WALLET_PROVIDERS.find((p) => p.id === providerId)!.label
  const sessionMessage = !reviewOpen && failure && failure.kind !== 'quote-changed' ? failure.message : null

  let summary
  if (user && cart.isPending) {
    summary = <Skeleton className="h-96 w-full" />
  } else if (items.length === 0) {
    summary = null
  } else if (quoteQuery.isError) {
    summary = (
      <div role="alert" className="rounded-lg bg-surface p-5 text-sm">
        <p>Não foi possível calcular o resumo do pedido.</p>
        <Button variant="link" className="h-auto p-0" onClick={() => void quoteQuery.refetch()}>
          Tentar novamente
        </Button>
      </div>
    )
  } else if (!quote) {
    summary = <Skeleton className="h-96 w-full" />
  } else {
    summary = (
      <section aria-labelledby="checkout-resumo" aria-busy={quoteStale} className={quoteStale ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <h2 id="checkout-resumo" className="text-lg font-bold">
          Seus NFTs
        </h2>
        <div aria-hidden="true" className="mt-2 mb-4 flex justify-between border-b border-line/60 pb-1 text-base font-bold">
          <span>NFTs</span>
          <span>Subtotal</span>
        </div>
        <OrderLines items={quote.items} label="Itens do pedido" />
        <p className="my-5 text-center text-sm">
          Tem um código promocional?{' '}
          <Link to="/cart" className="text-accent underline underline-offset-4 hover:no-underline">
            Aplique aqui
          </Link>
        </p>
        <OrderTotals
          totals={quote}
          testId="checkout-total"
          extra="Taxa estimada"
        />
      </section>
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
        <span aria-current="page">Pagamento</span>
      </nav>
      <h1 className="text-center text-xl font-bold lg:sr-only">Pagamento com carteira</h1>
      <CartNoticesPanel notices={notices} />

      {items.length === 0 && !(user && cart.isPending) ? (
        <EmptyCart />
      ) : (
        <div className="mt-6 flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_405px] lg:items-start lg:gap-x-[32px]">
          <div className="flex flex-col gap-8">
            <section aria-labelledby="checkout-perfil">
              <h2 id="checkout-perfil" className="mb-5 text-lg font-bold">
                Perfil do colecionador
              </h2>
              <CollectorForm
                form={form}
                network={network}
                onNetwork={setChosenNetwork}
                onValid={openReview}
              />
            </section>
            <section aria-labelledby="checkout-carteira">
              <h2 id="checkout-carteira" className="mb-4 text-lg font-bold">
                Carteira conectada
              </h2>
              <WalletPicker
                wallets={wallets}
                selectedId={wallet?.id ?? null}
                onSelect={(id) => {
                  setChosenWalletId(id)
                  setChosenNetwork(null)
                }}
                loading={walletsQuery.isPending && Boolean(user)}
                error={walletsQuery.isError}
                onRetry={() => void walletsQuery.refetch()}
              />
            </section>
          </div>

          <aside aria-label="Resumo do pedido" className="flex flex-col gap-6 rounded-t-3xl bg-surface px-6 pt-6 pb-8 lg:gap-6 lg:rounded-none lg:bg-transparent lg:p-0">
            {summary}
            <section aria-labelledby="checkout-conexao" className="flex flex-col gap-3">
              <h2 id="checkout-conexao" className="text-center text-lg font-bold lg:text-base">
                Carteira e rede
              </h2>
              <ConnectionPanel
                providerId={providerId}
                onProvider={setProviderId}
                connection={connection}
                walletLabel={wallet?.label ?? null}
              />
            </section>
            {quote ? (
              <p className="flex items-baseline justify-end gap-3 font-bold lg:hidden">
                <span>Total:</span>
                <span className="text-lg text-accent">{quote.totalEth} ETH</span>
              </p>
            ) : null}
            <div>
              <Button
                type="submit"
                form="checkout-form"
                className="h-[60px] w-full rounded-full text-base font-bold lg:h-[45px] lg:rounded-md lg:text-sm"
                disabled={Boolean(blocked) || submitter.mutation.isPending}
                aria-describedby={blocked ? 'checkout-bloqueio' : undefined}
              >
                Confirmar compra
              </Button>
              {blocked ? (
                <p id="checkout-bloqueio" className="mt-2 text-center text-sm text-muted">
                  {blocked}
                </p>
              ) : null}
              {sessionMessage ? (
                <p role="alert" className="mt-2 text-center text-sm text-danger">
                  {sessionMessage}
                </p>
              ) : null}
            </div>
          </aside>
        </div>
      )}

      {review && reviewOpen && quote ? (
        <ReviewDialog
          data={review.data}
          quote={failure?.kind === 'timeout' ? review.reviewed : quote}
          reviewed={review.reviewed}
          failure={failure}
          pending={submitter.mutation.isPending}
          onCancel={() => {
            submitter.reset()
            setReview(null)
          }}
          onSend={(changed) => {
            // Resposta perdida (timeout): o retry reenvia o MESMO conteúdo (mesma chave de idempotência), mesmo que
            // o pedido já tenha sido liquidado e esvaziado o carrinho vivo (achado pelo E2E).
            if (submitter.failure?.kind === 'timeout') {
              submitter.retryLast()
              return
            }
            const sending = failure?.kind === 'timeout' ? review.reviewed : quote
            if (changed) setReview({ ...review, reviewed: quote })
            submitter.submit(buildInput({ name: review.data.collector.name, email: review.data.collector.email }, sending))
          }}
        />
      ) : null}
      <p className="sr-only" role="status" aria-label="Estado do envio">
        {submitter.mutation.isPending ? `Enviando pedido com ${providerLabel}…` : ''}
      </p>
    </Container>
  )
}
