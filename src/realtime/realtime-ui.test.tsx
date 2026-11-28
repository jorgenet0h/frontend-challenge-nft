// Tempo real na UI: socket.io-client REAL contra o mock (MSW). Os eventos nascem só do mock
// (mutateNft/settleOrder/emitRaw/dropSocket); a UI nunca recebe evento por chamada direta ao cache.
import { StrictMode } from 'react'
import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { addCartItem, getQuote } from '@/api/endpoints'
import { sessionStore } from '@/api/session-store'
import type { CartItem } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'
import { settleOrder, mutateNft } from '@/mocks/engine'
import { setAutoSettle } from '@/mocks/runtime'
import { connectionCount, dropSocket, emitRaw } from '@/mocks/socket'
import { createAppRouter } from '@/router'
import { ANA, BRUNO, loginAs, placeOrder } from '@/test/helpers'
import { server } from '@/test/server'

vi.setConfig({ testTimeout: 20_000 })

const APE: CartItem = { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 } // Emerald Ape #042, 1.19 ETH

function renderApp(path: string, { strict = false }: { strict?: boolean } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const history = createMemoryHistory({ initialEntries: [path] })
  const router = createAppRouter(history)
  const app = <App router={router} queryClient={queryClient} />
  const view = render(strict ? <StrictMode>{app}</StrictMode> : app)
  return { queryClient, view }
}

/** Card do Emerald Ape na grade do catálogo (o hero tem outro link para o mesmo NFT). */
const catalogCard = async () => within(await screen.findByRole('list', { name: 'NFTs do catálogo' })).findByRole('link', { name: /Emerald Ape #042/ })

const connected = () => waitFor(() => expect(connectionCount()).toBeGreaterThan(0), { timeout: 5000 })
const gone = () => waitFor(() => expect(connectionCount()).toBe(0), { timeout: 5000 })

/** Conta requisições REST por rota (para provar reconciliação e descarte). */
function watchRequests() {
  const urls: string[] = []
  server.events.on('request:start', ({ request }) => {
    urls.push(`${request.method} ${new URL(request.url).pathname}`)
  })
  return { count: (suffix: string) => urls.filter((u) => u.endsWith(suffix)).length }
}

afterEach(() => {
  server.events.removeAllListeners()
})

describe('conexão: ciclo de vida', () => {
  it('visitante não conecta; login conecta uma vez; logout libera a conexão', async () => {
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    await new Promise((r) => setTimeout(r, 200))
    expect(connectionCount()).toBe(0)

    await act(async () => {
      await loginAs(ANA)
    })
    await connected()
    expect(connectionCount()).toBe(1)

    act(() => sessionStore.clear())
    await gone()
  })

  it('StrictMode e unmount: sem conexão duplicada nem vazada', async () => {
    await loginAs(ANA)
    const { view } = renderApp('/', { strict: true })
    await connected()
    await new Promise((r) => setTimeout(r, 200))
    expect(connectionCount()).toBe(1)
    view.unmount()
    await gone()
  })

  it('troca de usuário: a conexão de Ana é encerrada e o evento de pedido dela não chega a Bruno', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    await addCartItem(APE)
    const order = await placeOrder('k-troca', { items: [APE] })
    const { queryClient } = renderApp('/')
    await connected()

    await act(async () => {
      sessionStore.clear()
      await loginAs(BRUNO)
    })
    await waitFor(() => expect(connectionCount()).toBe(1), { timeout: 5000 })
    // Bruno recebe o evento de pedido de Ana (se o servidor o entregasse): é ignorado e nada entra no cache dele.
    emitRaw('order.updated', {
      eventId: 'evt-ana-1',
      type: 'order.updated',
      userId: 'user_ana',
      resource: { type: 'order', id: order.id },
      version: 99,
      occurredAt: new Date().toISOString(),
      data: { orderId: order.id, status: 'confirmed', declineReason: null },
    })
    await new Promise((r) => setTimeout(r, 200))
    expect(queryClient.getQueryData(queryKeys.order('user_bruno', order.id))).toBeUndefined()
    expect(queryClient.getQueryData(queryKeys.order('user_ana', order.id))).toBeUndefined()
  })
})

describe('nft.updated', () => {
  it('atualiza o catálogo (preço e disponibilidade) sem recarregar', async () => {
    await loginAs(ANA)
    renderApp('/')
    await connected()
    const card = await catalogCard()
    expect(within(card).getByText('1.19 ETH')).toBeInTheDocument()

    act(() => void mutateNft('nft-001', { priceEth: '1.30' }))
    await waitFor(() => expect(within(within(screen.getByRole('list', { name: 'NFTs do catálogo' })).getByRole('link', { name: /Emerald Ape #042/ })).getByText('1.30 ETH')).toBeInTheDocument())
  })

  it('atualiza o detalhe e avisa por toast acessível', async () => {
    await loginAs(ANA)
    renderApp('/nft/nft-001')
    await connected()
    await screen.findByRole('heading', { level: 1, name: /Emerald Ape #042/ })

    act(() => void mutateNft('nft-001', { priceEth: '1.45' }))
    await waitFor(() => expect(screen.getAllByText('1.45 ETH').length).toBeGreaterThan(0))
    expect(await screen.findByText('Preço ou disponibilidade atualizados')).toBeInTheDocument()
  })

  it('carrinho: avisa a mudança e atualiza o resumo com o total vindo de /quote', async () => {
    await loginAs(ANA)
    await addCartItem(APE)
    renderApp('/cart')
    await connected()
    await waitFor(async () => expect((await screen.findByTestId('cart-total')).textContent).toContain('2.396'))

    act(() => void mutateNft('nft-001', { priceEth: '1.50' }))
    const notices = screen.getByRole('status', { name: 'Avisos do carrinho' })
    expect(await within(notices).findByText(/O preço ou a disponibilidade de Emerald Ape #042 mudou/)).toBeInTheDocument()
    const quote = await getQuote({ items: [APE], network: 'ethereum' })
    expect(quote.totalEth).not.toBe('2.396')
    await waitFor(() => expect(screen.getByTestId('cart-total').textContent).toContain(quote.totalEth))
  })

  it('duplicado e antigo são descartados (sem refetch nem regressão); mais novo é aplicado', async () => {
    await loginAs(ANA)
    renderApp('/')
    await connected()
    await catalogCard()

    act(() => void mutateNft('nft-001', { priceEth: '1.60' }))
    await waitFor(() => expect(within(within(screen.getByRole('list', { name: 'NFTs do catálogo' })).getByRole('link', { name: /Emerald Ape #042/ })).getByText('1.60 ETH')).toBeInTheDocument())
    await new Promise((r) => setTimeout(r, 200))

    const requests = watchRequests()
    const event = {
      eventId: 'evt-fixo',
      type: 'nft.updated',
      resource: { type: 'nft', id: 'nft-001' },
      version: 50,
      occurredAt: new Date().toISOString(),
      data: { nftId: 'nft-001', priceEth: '9.99', oldPriceEth: null, editions: [] },
    }
    act(() => void emitRaw('nft.updated', event))
    await waitFor(() => expect(requests.count('/nfts')).toBe(2)) // versão mais nova: aplicada e reconciliada (grade + destaques do hero)
    const afterNew = requests.count('/nfts')

    act(() => {
      emitRaw('nft.updated', event) // duplicado (mesmo eventId)
      emitRaw('nft.updated', { ...event, eventId: 'evt-antigo', version: 10 }) // antigo (versão menor que a vista)
    })
    await new Promise((r) => setTimeout(r, 300))
    expect(requests.count('/nfts')).toBe(afterNew)
  })

  it('versão vista via REST (observador do cache) faz descartar evento anterior', async () => {
    await loginAs(ANA)
    renderApp('/nft/nft-001')
    await connected()
    await screen.findByRole('heading', { level: 1, name: /Emerald Ape #042/ })
    const requests = watchRequests()
    // O REST já trouxe a versão atual (1). Evento de versão 1 com outro eventId é anterior/igual: descartado.
    act(() =>
      void emitRaw('nft.updated', {
        eventId: 'evt-igual',
        type: 'nft.updated',
        resource: { type: 'nft', id: 'nft-001' },
        version: 1,
        occurredAt: new Date().toISOString(),
        data: { nftId: 'nft-001', priceEth: '8.88', oldPriceEth: null, editions: [] },
      }),
    )
    await new Promise((r) => setTimeout(r, 300))
    expect(requests.count('/nfts/nft-001')).toBe(0)
    expect(screen.queryByText('8.88 ETH')).toBeNull()
  })
})

describe('checkout: cotação desatualizada', () => {
  it('nft.updated com a revisão aberta atualiza o resumo e exige "Confirmar novo valor"', async () => {
    const user = userEvent.setup()
    setAutoSettle(false)
    await loginAs(ANA)
    await addCartItem(APE)
    renderApp('/checkout')
    await connected()
    await user.click(await screen.findByRole('button', { name: 'Conectar carteira' }))
    await user.click(await screen.findByRole('button', { name: 'Aprovar' }))
    await screen.findByText(/Conectado:/)
    const confirm = await screen.findByRole('button', { name: 'Confirmar compra' })
    await waitFor(() => expect(confirm).toBeEnabled())
    await user.click(confirm)
    const review = within(await screen.findByRole('dialog', { name: 'Revisar pedido' }))
    expect(review.getByRole('button', { name: 'Enviar pedido' })).toBeInTheDocument()

    act(() => void mutateNft('nft-001', { priceEth: '1.40' }))
    await review.findByRole('button', { name: 'Confirmar novo valor' })
    expect(review.queryByRole('button', { name: 'Enviar pedido' })).toBeNull()
    const quote = await getQuote({ items: [APE], network: 'ethereum' })
    expect(review.getByTestId('review-total')).toHaveTextContent(`${quote.totalEth} ETH`)
  })
})

describe('order.updated', () => {
  async function pendingOrder() {
    setAutoSettle(false)
    await loginAs(ANA)
    await addCartItem(APE)
    return placeOrder('k-rt-ui', { items: [APE] })
  }

  it('pedido pendente vira confirmado em tempo real (antes do polling de 1,5 s)', async () => {
    const order = await pendingOrder()
    renderApp(`/order/${order.id}`)
    await screen.findByText('Aguardando confirmação')
    await connected()

    act(() => void settleOrder(order.id, 'confirmed'))
    expect(await screen.findByText('Seus NFTs agora estão na sua carteira', {}, { timeout: 1000 })).toBeInTheDocument()
  })

  it('pedido pendente vira recusado em tempo real', async () => {
    const order = await pendingOrder()
    renderApp(`/order/${order.id}`)
    await screen.findByText('Aguardando confirmação')
    await connected()

    act(() => void settleOrder(order.id, 'declined', 'Saldo insuficiente'))
    expect(await screen.findByText('Pagamento recusado', {}, { timeout: 1000 })).toBeInTheDocument()
    expect(screen.getByText(/Saldo insuficiente/)).toBeInTheDocument()
  })

  it('evento de outro userId é ignorado', async () => {
    const order = await pendingOrder()
    renderApp(`/order/${order.id}`)
    await screen.findByText('Aguardando confirmação')
    await connected()

    act(() =>
      void emitRaw('order.updated', {
        eventId: 'evt-alheio',
        type: 'order.updated',
        userId: 'user_bruno',
        resource: { type: 'order', id: order.id },
        version: 50,
        occurredAt: new Date().toISOString(),
        data: { orderId: order.id, status: 'confirmed', declineReason: null },
      }),
    )
    await new Promise((r) => setTimeout(r, 400))
    expect(screen.getByText('Aguardando confirmação')).toBeInTheDocument()
  })
})

describe('reconexão', () => {
  it('mostra "Reconectando…", reconecta e reconcilia as consultas ativas por REST', async () => {
    await loginAs(ANA)
    await addCartItem(APE)
    renderApp('/cart')
    await connected()
    await waitFor(async () => expect((await screen.findByTestId('cart-total')).textContent).toContain('2.396'))
    const requests = watchRequests()

    act(() => void dropSocket())
    const status = screen.getByRole('status', { name: 'Conexão em tempo real' })
    expect(await within(status).findByText('Reconectando…')).toBeInTheDocument()
    await waitFor(() => expect(within(status).queryByText('Reconectando…')).toBeNull(), { timeout: 8000 })
    await waitFor(() => expect(requests.count('/cart')).toBeGreaterThan(0))
    expect(requests.count('/quote')).toBeGreaterThan(0)
  })

  it('pedido pendente: o que aconteceu durante a queda é recuperado por REST, sem nova compra', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    await addCartItem(APE)
    const order = await placeOrder('k-queda', { items: [APE] })
    renderApp(`/order/${order.id}`)
    await screen.findByText('Aguardando confirmação')
    await connected()

    act(() => void dropSocket())
    await waitFor(() => expect(connectionCount()).toBe(0))
    act(() => void settleOrder(order.id, 'confirmed')) // ninguém ouvindo: o evento se perde
    expect(await screen.findByText('Seus NFTs agora estão na sua carteira', {}, { timeout: 8000 })).toBeInTheDocument()
    expect(connectionCount()).toBe(1)
  })
})
