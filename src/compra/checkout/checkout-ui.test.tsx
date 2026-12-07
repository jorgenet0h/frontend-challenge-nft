import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import axios, { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { http } from '@/api/client'
import { addCartItem, getCart, getQuote } from '@/api/endpoints'
import { checkoutStorage } from '@/compra/checkout/checkout-storage'
import type { CartItem } from '@/domain/schemas'
import * as engine from '@/mocks/engine'
import { resetRuntime, setAutoSettle, setLatencyScale } from '@/mocks/runtime'
import { createAppRouter } from '@/router'
import { ANA, BRUNO, loginAs, placeOrder } from '@/test/helpers'
import { server } from '@/test/server'

vi.setConfig({ testTimeout: 20_000 })

const APE: CartItem = { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 } // Emerald Ape #042, 1.19 ETH
const NOMAD: CartItem = { nftId: 'nft-005', editionId: 'ed-1-50', quantity: 1 } // Violet Nomad #314, 1.39 ETH

function renderApp(path = '/checkout') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const history = createMemoryHistory({ initialEntries: [path] })
  const router = createAppRouter(history)
  const view = render(<App router={router} queryClient={queryClient} />)
  return { router, queryClient, view }
}

async function prepare(items: CartItem[] = [APE], creds = ANA) {
  const session = await loginAs(creds)
  for (const item of items) await addCartItem(item)
  return session
}

const confirmButton = () => screen.findByRole('button', { name: 'Confirmar compra' })

async function connect(user: UserEvent) {
  await user.click(await screen.findByRole('button', { name: 'Conectar carteira' }))
  await user.click(await screen.findByRole('button', { name: 'Aprovar' }))
  await screen.findByText(/Conectado:/)
}

async function openReview(user: UserEvent) {
  await connect(user)
  const button = await confirmButton()
  await waitFor(() => expect(button).toBeEnabled())
  await user.click(button)
  return within(await screen.findByRole('dialog', { name: 'Revisar pedido' }))
}

async function sendOrder(user: UserEvent) {
  const review = await openReview(user)
  await user.click(review.getByRole('button', { name: 'Enviar pedido' }))
  return review
}

const orderPosts = (() => {
  const keys: string[] = []
  return {
    keys,
    start() {
      keys.length = 0
      server.events.on('request:start', ({ request }) => {
        if (request.method === 'POST' && new URL(request.url).pathname.endsWith('/orders')) {
          keys.push(request.headers.get('idempotency-key') ?? '')
        }
      })
    },
    stop: () => server.events.removeAllListeners(),
  }
})()

const ordersOf = (userId = 'user_ana') => engine.listOrders(userId)
const originalAdapter = http.defaults.adapter

/**
 * O `timeout` do Axios não dispara no XHR do jsdom interceptado pelo MSW; este adaptador reproduz o
 * que o navegador faria: a requisição segue no servidor, mas o cliente desiste após `ms` (ECONNABORTED).
 */
function simulateClientTimeout(ms: number) {
  const base = axios.getAdapter(['xhr', 'http', 'fetch'])
  http.defaults.adapter = (config) =>
    Promise.race([
      base(config),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new AxiosError(`timeout of ${ms}ms exceeded`, 'ECONNABORTED', config)), ms)
      }),
    ])
}

beforeEach(() => orderPosts.start())
afterEach(() => {
  orderPosts.stop()
  http.defaults.adapter = originalAdapter
})

describe('checkout: tela e carteira', () => {
  it('mostra dados do colecionador, carteiras do usuário e resumo vindo da cotação', async () => {
    await prepare()
    renderApp()
    const quote = await getQuote({ items: [APE], network: 'ethereum' })
    expect(await screen.findByLabelText(/Nome de exibição/)).toHaveValue('Ana')
    expect(screen.getByLabelText(/E-mail/)).toHaveValue('ana@example.com')
    expect(await screen.findByRole('radio', { name: /Carteira principal/ })).toBeChecked()
    expect(await screen.findByTestId('checkout-total')).toHaveTextContent(`${quote.totalEth} ETH`)
    expect(quote.totalEth).toBe('2.396')
    expect(screen.getByText('0.016 ETH')).toBeInTheDocument()
  })

  it('conexão simulada: recusa, nova tentativa, aprovação e desconexão controlam o envio; formulário é validado', async () => {
    const user = userEvent.setup()
    await prepare()
    renderApp()
    const button = await confirmButton()
    expect(button).toBeDisabled()
    expect(await screen.findByText('Conecte a carteira para continuar.')).toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: 'Conectar carteira' }))
    await user.click(await screen.findByRole('button', { name: 'Recusar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Conexão recusada')
    expect(button).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Tentar conectar novamente' }))
    await user.click(await screen.findByRole('button', { name: 'Aprovar' }))
    expect(await screen.findByText(/Conectado:/)).toBeInTheDocument()
    await waitFor(() => expect(button).toBeEnabled())

    await user.click(screen.getByRole('button', { name: 'Desconectar' }))
    await waitFor(() => expect(button).toBeDisabled())

    await connect(user)
    const name = screen.getByLabelText(/Nome de exibição/)
    await user.clear(name)
    await user.click(button)
    expect(await screen.findByText('Informe ao menos 2 caracteres')).toBeInTheDocument()
    expect(name).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('bruno sem carteira: estado vazio com link para /wallets e envio bloqueado', async () => {
    await prepare([APE], BRUNO)
    renderApp()
    expect(await screen.findByText('Você ainda não tem carteira cadastrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cadastrar carteira' })).toHaveAttribute('href', '/wallets')
    expect(await confirmButton()).toBeDisabled()
    expect(screen.getByText('Cadastre uma carteira para continuar.')).toBeInTheDocument()
  })

  it('carrinho vazio: estado vazio com link para explorar', async () => {
    await prepare([])
    renderApp()
    expect(await screen.findByText('Seu carrinho está vazio')).toBeInTheDocument()
  })
})

describe('checkout: compra completa e pedido', () => {
  it('revisa, envia, aguarda e mostra o recibo do pedido confirmado; limpa só o que foi comprado', async () => {
    const user = userEvent.setup()
    await prepare()
    setAutoSettle(false)
    const { router } = renderApp()
    const review = await openReview(user)
    expect(review.getByText('Emerald Ape #042')).toBeInTheDocument()
    expect(review.getByTestId('review-total')).toHaveTextContent('2.396 ETH')
    await user.click(review.getByRole('button', { name: 'Enviar pedido' }))

    // pendente: tela de espera acessível e nenhum recibo
    expect(await screen.findByText('Aguardando confirmação')).toBeInTheDocument()
    expect(screen.queryByText('Seus NFTs agora estão na sua carteira')).toBeNull()
    expect(router.state.location.pathname).toBe('/order/ord-00001')
    expect(checkoutStorage.getPendingOrderId('user_ana')).toBe('ord-00001')

    // outro item entra no carrinho antes da liquidação: só o comprado deve sair
    await addCartItem(NOMAD)
    act(() => {
      engine.settleOrder('ord-00001', 'confirmed')
    })
    const receipt = within(await screen.findByRole('dialog', { name: 'Seus NFTs agora estão na sua carteira' }, { timeout: 5000 }))
    expect(receipt.getByText('Emerald Ape #042')).toBeInTheDocument()
    expect(receipt.getByTestId('receipt-total')).toHaveTextContent('2.396 ETH')
    const order = ordersOf()[0]!
    expect(order.status).toBe('confirmed')
    expect(receipt.getByTestId('receipt-tx')).toHaveTextContent(order.receipt.txHash.slice(0, 6))
    expect(receipt.getByRole('link', { name: /Ver no Etherscan/ })).toHaveAttribute('href', order.receipt.explorerUrl)
    expect((await getCart()).items).toEqual([NOMAD])
    expect(await screen.findByRole('link', { name: 'Carrinho, 1 item', hidden: true }, { timeout: 3000 })).toBeInTheDocument()
    expect(checkoutStorage.getPendingOrderId('user_ana')).toBeNull()
    expect(orderPosts.keys).toHaveLength(1)
  })

  it('payment-declined: mostra recusa acessível e "Tentar novamente" volta ao checkout com os itens', async () => {
    const user = userEvent.setup()
    await prepare()
    resetRuntime('payment-declined')
    setLatencyScale(0)
    const { router } = renderApp()
    await sendOrder(user)
    const alert = await screen.findByRole('alert', {}, { timeout: 5000 })
    expect(alert).toHaveTextContent('Pagamento recusado')
    expect(screen.queryByText('Seus NFTs agora estão na sua carteira')).toBeNull()
    expect((await getCart()).items).toEqual([APE])
    await user.click(screen.getByRole('link', { name: 'Tentar novamente' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout'))
    expect(await screen.findByText('Emerald Ape #042')).toBeInTheDocument()
    expect(checkoutStorage.getPendingOrderId('user_ana')).toBeNull()
  })

  it('clique repetido em "Enviar pedido" cria um único pedido', async () => {
    const user = userEvent.setup()
    await prepare()
    setAutoSettle(false)
    renderApp()
    const review = await openReview(user)
    await user.dblClick(review.getByRole('button', { name: 'Enviar pedido' }))
    await screen.findByText('Aguardando confirmação')
    expect(orderPosts.keys).toHaveLength(1)
    expect(ordersOf()).toHaveLength(1)
  })

  it('order-timeout: o retry reutiliza a mesma chave e recupera o mesmo pedido', async () => {
    const user = userEvent.setup()
    await prepare()
    resetRuntime('order-timeout')
    setLatencyScale(0)
    setAutoSettle(false)
    simulateClientTimeout(300)
    const { router } = renderApp()
    const review = await sendOrder(user)
    expect(await review.findByText(/Não recebemos a resposta do servidor/, {}, { timeout: 3000 })).toBeInTheDocument()
    // o pedido foi criado no servidor, mas a resposta nunca chegou
    expect(ordersOf()).toHaveLength(1)
    await user.click(review.getByRole('button', { name: 'Tentar novamente' }))
    await screen.findByText('Aguardando confirmação')
    expect(ordersOf()).toHaveLength(1)
    expect(router.state.location.pathname).toBe(`/order/${ordersOf()[0]!.id}`)
    expect(orderPosts.keys).toHaveLength(2)
    expect(orderPosts.keys[0]).toBeTruthy()
    expect(orderPosts.keys[1]).toBe(orderPosts.keys[0])
  })

  it('recupera o pedido pendente após remount (refresh) sem criar outro', async () => {
    const user = userEvent.setup()
    await prepare()
    setAutoSettle(false)
    const first = renderApp()
    await sendOrder(user)
    await screen.findByText('Aguardando confirmação')
    first.view.unmount()

    const second = renderApp('/checkout')
    expect(await screen.findByText('Aguardando confirmação')).toBeInTheDocument()
    await waitFor(() => expect(second.router.state.location.pathname).toBe('/order/ord-00001'))
    expect(ordersOf()).toHaveLength(1)
    expect(orderPosts.keys).toHaveLength(1)

    // a liquidação posterior é percebida pelo polling leve
    act(() => {
      engine.settleOrder('ord-00001', 'confirmed')
    })
    expect(await screen.findByRole('dialog', { name: 'Seus NFTs agora estão na sua carteira' }, { timeout: 5000 })).toBeInTheDocument()
  })

  it('recibo é snapshot imutável: mudança de preço no catálogo não o altera', async () => {
    await prepare()
    await placeOrder('k-recibo', { items: [APE], collector: { name: 'Ana', email: 'ana@example.com' } })
    engine.settleOrder('ord-00001', 'confirmed')
    const { queryClient } = renderApp('/order/ord-00001')
    const receipt = within(await screen.findByRole('dialog', { name: 'Seus NFTs agora estão na sua carteira' }))
    expect(receipt.getByTestId('receipt-total')).toHaveTextContent('2.396 ETH')
    expect(receipt.getAllByText('2.38 ETH').length).toBeGreaterThan(0)

    engine.mutateNft('nft-001', { priceEth: '9.99', oldPriceEth: '1.19' })
    await act(async () => {
      await queryClient.invalidateQueries()
    })
    expect(receipt.getByTestId('receipt-total')).toHaveTextContent('2.396 ETH')
    expect(receipt.getAllByText('2.38 ETH').length).toBeGreaterThan(0)
    expect(receipt.queryByText(/9\.99/)).toBeNull()
  })

  it('pedido de outro usuário não é exibido', async () => {
    await prepare()
    await placeOrder('k-ana', { items: [APE], collector: { name: 'Ana', email: 'ana@example.com' } })
    engine.settleOrder('ord-00001', 'confirmed')
    await prepare([], BRUNO)
    renderApp('/order/ord-00001')
    expect(await screen.findByText('Pedido não encontrado')).toBeInTheDocument()
    expect(screen.queryByText('Seus NFTs agora estão na sua carteira')).toBeNull()
  })
})

describe('checkout: revalidação e conflitos', () => {
  it('price-changed-on-checkout: atualiza o resumo e exige "Confirmar novo valor" com nova chave', async () => {
    const user = userEvent.setup()
    await prepare()
    resetRuntime('price-changed-on-checkout')
    setLatencyScale(0)
    setAutoSettle(false)
    renderApp()
    const review = await sendOrder(user)
    expect(await review.findByText(/Os valores mudaram/)).toBeInTheDocument()
    expect(ordersOf()).toHaveLength(0)
    expect(review.getByTestId('review-total')).toHaveTextContent('2.596 ETH')
    expect(review.getByText(/Total anterior: 2\.396 ETH/)).toBeInTheDocument()
    expect(review.queryByRole('button', { name: 'Enviar pedido' })).toBeNull()

    await user.click(review.getByRole('button', { name: 'Confirmar novo valor' }))
    await screen.findByText('Aguardando confirmação')
    expect(ordersOf()).toHaveLength(1)
    expect(ordersOf()[0]!.receipt.totalEth).toBe('2.596')
    expect(orderPosts.keys).toHaveLength(2)
    expect(orderPosts.keys[1]).not.toBe(orderPosts.keys[0])
  })

  it('sold-out-on-checkout: item indisponível bloqueia o envio e preserva o carrinho', async () => {
    const user = userEvent.setup()
    await prepare()
    resetRuntime('sold-out-on-checkout')
    setLatencyScale(0)
    renderApp()
    const review = await sendOrder(user)
    expect(await review.findByText('Alguns itens não estão mais disponíveis.')).toBeInTheDocument()
    expect(review.getByRole('button', { name: 'Enviar pedido' })).toBeDisabled()
    expect(review.getAllByText('Indisponível').length).toBeGreaterThan(0)
    expect(review.getByRole('link', { name: 'Voltar ao carrinho' })).toHaveAttribute('href', '/cart')
    expect((await getCart()).items).toEqual([APE])
    expect(ordersOf()).toHaveLength(0)
    expect(orderPosts.keys).toHaveLength(1)
  })

  it('IDEMPOTENCY_CONFLICT: mostra o conflito e o novo envio usa outra chave', async () => {
    const user = userEvent.setup()
    const session = await prepare()
    setAutoSettle(false)
    const items = (await getCart()).items
    // chave antiga, usada por outro conteúdo (nome do colecionador diferente)
    await placeOrder('chave-antiga', { items, collector: { name: 'Outra Pessoa', email: 'ana@example.com' } })
    const quote = await getQuote({ items, couponCode: null, network: 'ethereum' })
    checkoutStorage.setAttempt(session.user.id, {
      key: 'chave-antiga',
      fingerprint: JSON.stringify({
        items,
        couponCode: null,
        network: 'ethereum',
        walletId: 'wallet_ana_1',
        quoteId: quote.quoteId,
        collector: { name: session.user.displayName, email: session.user.email },
      }),
    })
    orderPosts.keys.length = 0
    renderApp()
    const review = await sendOrder(user)
    expect(await review.findByText(/conflita com um envio anterior/)).toBeInTheDocument()
    expect(checkoutStorage.getAttempt(session.user.id)).toBeNull()
    await user.click(review.getByRole('button', { name: 'Enviar pedido' }))
    await screen.findByText('Aguardando confirmação')
    expect(orderPosts.keys).toHaveLength(2)
    expect(orderPosts.keys[0]).toBe('chave-antiga')
    expect(orderPosts.keys[1]).not.toBe('chave-antiga')
    expect(ordersOf()).toHaveLength(2)
  })
})

describe('checkout: sessão expirada', () => {
  it('preserva formulário e carteira, e após novo login o envio não duplica o pedido', async () => {
    const user = userEvent.setup()
    await prepare()
    setAutoSettle(false)
    renderApp()
    const review = await openReview(user)
    const name = screen.getByLabelText(/Nome de exibição/, { selector: 'input' })
    expect(name).toBeInTheDocument()

    act(() => {
      engine.expireSessions()
    })
    await user.click(review.getByRole('button', { name: 'Enviar pedido' }))
    const login = within(await screen.findByRole('dialog'))
    expect(ordersOf()).toHaveLength(0)
    expect(screen.getByLabelText(/Nome de exibição/, { selector: 'input' })).toHaveValue('Ana')

    await user.type(login.getByLabelText('E-mail'), ANA.email)
    await user.type(login.getByLabelText('Senha'), ANA.password)
    const submit = login.getAllByRole('button', { name: 'Entrar' })
    await user.click(submit[submit.length - 1]!)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByText(/Conectado:/)).toBeInTheDocument()
    const button = await confirmButton()
    await waitFor(() => expect(button).toBeEnabled())
    await user.click(button)
    const again = within(await screen.findByRole('dialog', { name: 'Revisar pedido' }))
    await user.click(again.getByRole('button', { name: 'Enviar pedido' }))
    await screen.findByText('Aguardando confirmação')
    expect(ordersOf()).toHaveLength(1)
    expect(orderPosts.keys).toHaveLength(2)
    expect(orderPosts.keys[1]).toBe(orderPosts.keys[0])
  })
})
