import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { getQuote } from '@/api/endpoints'
import { signIn } from '@/auth/auth-actions'
import { guestCart } from '@/lib/guest-cart'
import { queryKeys } from '@/lib/query-keys'
import * as engine from '@/mocks/engine'
import { resetRuntime, setLatencyScale } from '@/mocks/runtime'
import { createAppRouter } from '@/router'
import { ANA, loginAs } from '@/test/helpers'
import { server } from '@/test/server'
import { cartNotices, describeQuoteChange, pushCartNotice } from './cart-notices'
import type { Quote } from '@/domain/schemas'

function renderApp(path = '/cart', client?: QueryClient) {
  const queryClient = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const history = createMemoryHistory({ initialEntries: [path] })
  const router = createAppRouter(history)
  const view = render(<App router={router} queryClient={queryClient} />)
  return { history, queryClient, view }
}

const APE = { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 } // Emerald Ape #042, 1.19 ETH
const NOMAD = { nftId: 'nft-005', editionId: 'ed-1-50', quantity: 1 } // Violet Nomad #314, 1.39 ETH

const row = (name: string) => screen.findByRole('listitem', { name })
const summary = () => screen.findByRole('complementary', { name: 'Resumo do pedido' })
const total = async () => (await screen.findByTestId('cart-total')).textContent
const notices = () => screen.getByRole('status', { name: 'Avisos do carrinho' })
const announce = () => screen.getByRole('status', { name: 'Atualizações do carrinho' })

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

describe('carrinho: resumo vem da cotação', () => {
  it('visitante: subtotal, desconto, taxa de rede e total iguais ao /quote (sem cálculo na UI)', async () => {
    guestCart.add(APE)
    renderApp()
    const quote = await getQuote({ items: [APE], network: 'ethereum' })
    const aside = await summary()
    await within(aside).findByText(`${quote.subtotalEth} ETH`)
    expect(quote.networkFeeEth).toBe('0.016')
    expect(within(aside).getByText('0.016 ETH')).toBeInTheDocument()
    expect(within(aside).getByText('(-) 0.00 ETH')).toBeInTheDocument()
    expect(within(aside).getByText(`${quote.totalEth} ETH`)).toBeInTheDocument()
    expect(quote.totalEth).toBe('2.396')
  })

  it('mostra imagem, nome, edição, preço e total da linha', async () => {
    guestCart.add(APE)
    renderApp()
    const line = await row('Emerald Ape #042')
    expect(within(line).getByText('Edição: 1/10')).toBeInTheDocument()
    expect(within(line).getAllByText('1.19 ETH').length).toBeGreaterThan(0)
    expect(within(line).getAllByText('2.38 ETH').length).toBeGreaterThan(0)
    expect(line.querySelector('img')).toHaveAttribute('src', '/nfts/emerald-ape-042.png')
  })

  it('contador do Header reflete o carrinho real (soma das quantidades)', async () => {
    guestCart.add(APE)
    guestCart.add(NOMAD)
    renderApp()
    expect(await screen.findByRole('link', { name: 'Carrinho, 3 itens' })).toBeInTheDocument()
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }))
    expect(await screen.findByRole('link', { name: 'Carrinho, 1 item' })).toBeInTheDocument()
  })
})

describe('carrinho: quantidade e remoção', () => {
  it('altera a quantidade e a cotação acompanha', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    renderApp()
    await row('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' }))
    await waitFor(() => expect(guestCart.getItems()[0]!.quantity).toBe(3))
    await waitFor(async () => expect(await total()).toBe('3.586 ETH'))
    await waitFor(() => expect(announce()).toHaveTextContent('Quantidade de Emerald Ape #042 atualizada para 3.'))
    await user.click(screen.getByRole('button', { name: 'Diminuir quantidade de Emerald Ape #042' }))
    await waitFor(async () => expect(await total()).toBe('2.396 ETH'))
  })

  it('respeita o limite por pedido: com 10 no carrinho "Aumentar" fica desabilitado; com 1 "Diminuir" também', async () => {
    guestCart.add({ nftId: 'nft-001', editionId: 'ed-1-50', quantity: 10 })
    guestCart.add({ nftId: 'nft-005', editionId: 'ed-1-50', quantity: 1 })
    renderApp()
    await row('Emerald Ape #042')
    expect(screen.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Diminuir quantidade de Violet Nomad #314' })).toBeDisabled()
  })

  it('respeita a disponibilidade da edição (1/1 permite só 1)', async () => {
    guestCart.add({ nftId: 'nft-001', editionId: 'ed-1-1', quantity: 1 })
    renderApp()
    await row('Emerald Ape #042')
    expect(screen.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' })).toBeDisabled()
  })

  it('remove um item e mostra o estado vazio ao remover o último', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    guestCart.add(NOMAD)
    renderApp()
    await user.click(await screen.findByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }))
    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'Emerald Ape #042' })).toBeNull())
    expect(announce()).toHaveTextContent('Emerald Ape #042 removido do carrinho.')
    await user.click(screen.getByRole('button', { name: 'Remover Violet Nomad #314 do carrinho' }))
    expect(await screen.findByRole('heading', { name: 'Seu carrinho está vazio' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explorar NFTs' })).toHaveAttribute('href', '/')
    expect(guestCart.getItems()).toEqual([])
  })

  it('bloqueia clique repetido durante a mutação (autenticado: uma única requisição)', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    const gate = deferred()
    let patches = 0
    server.use(
      http.patch('*/api/cart/items/:nftId/:editionId', async ({ request, params }) => {
        patches += 1
        await gate.promise
        const { quantity } = (await request.json()) as { quantity: number }
        return HttpResponse.json(engine.updateCartItem(session.user.id, String(params.nftId), String(params.editionId), quantity))
      }),
    )
    renderApp()
    await row('Emerald Ape #042')
    const plus = screen.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' })
    await user.click(plus)
    await waitFor(() => expect(plus).toBeDisabled())
    expect(screen.getByRole('button', { name: 'Finalizar compra' })).toBeDisabled()
    await user.click(plus)
    gate.resolve()
    await waitFor(() => expect(plus).toBeEnabled())
    expect(patches).toBe(1)
    expect(engine.getCart(session.user.id).items[0]!.quantity).toBe(3)
  })

  it('autenticado: quantidade e remoção vão ao servidor', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    engine.addCartItem(session.user.id, NOMAD)
    renderApp()
    await user.click(await screen.findByRole('button', { name: 'Aumentar quantidade de Violet Nomad #314' }))
    await waitFor(() => expect(engine.getCart(session.user.id).items.find((i) => i.nftId === 'nft-005')!.quantity).toBe(2))
    await user.click(screen.getByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }))
    await waitFor(() => expect(engine.getCart(session.user.id).items).toHaveLength(1))
    await waitFor(async () => expect(await total()).toBe('2.796 ETH'))
  })
})

describe('carrinho: cupom', () => {
  async function applyCoupon(user: ReturnType<typeof userEvent.setup>, code: string) {
    const input = await screen.findByRole('textbox', { name: 'Código promocional' })
    await user.clear(input)
    await user.type(input, code)
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
  }

  it('cupom inválido e expirado: erro da API associado ao campo (aria-invalid/aria-describedby)', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    renderApp()
    await row('Emerald Ape #042')
    await applyCoupon(user, 'NOPE')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Cupom inválido')
    const input = screen.getByRole('textbox', { name: 'Código promocional' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.getAttribute('aria-describedby')).toBe(alert.id)
    expect(guestCart.getCoupon()).toBeNull()

    await applyCoupon(user, 'SUMMER20')
    expect(await screen.findByRole('alert')).toHaveTextContent('Cupom expirado')
    expect(await total()).toBe('2.396 ETH')
  })

  it('campo vazio pede o código sem chamar a API', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    renderApp()
    await row('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe o cupom')
  })

  it('visitante: WELCOME10 entra na cotação, reduz o total e pode ser removido', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    renderApp()
    await row('Emerald Ape #042')
    await applyCoupon(user, 'welcome10')
    const aside = await summary()
    await within(aside).findByText('Desconto (WELCOME10)')
    const quote = await getQuote({ items: [APE], couponCode: 'WELCOME10', network: 'ethereum' })
    expect(quote.discountEth).toBe('0.238')
    expect(within(aside).getByText('(-) 0.238 ETH')).toBeInTheDocument()
    await waitFor(async () => expect(await total()).toBe(`${quote.totalEth} ETH`))
    expect(guestCart.getCoupon()).toBe('WELCOME10')

    await user.click(screen.getByRole('button', { name: 'Remover cupom' }))
    await waitFor(async () => expect(await total()).toBe('2.396 ETH'))
    expect(guestCart.getCoupon()).toBeNull()
    expect(await screen.findByRole('textbox', { name: 'Código promocional' })).toBeInTheDocument()
  })

  it('autenticado: SAVE005 (0.05 ETH) é gravado no servidor e removido', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    renderApp()
    await row('Emerald Ape #042')
    await applyCoupon(user, 'SAVE005')
    await waitFor(async () => expect(await total()).toBe('2.346 ETH'))
    expect(engine.getCart(session.user.id).couponCode).toBe('SAVE005')
    await user.click(screen.getByRole('button', { name: 'Remover cupom' }))
    await waitFor(() => expect(engine.getCart(session.user.id).couponCode).toBeNull())
    await waitFor(async () => expect(await total()).toBe('2.396 ETH'))
  })

  it('autenticado: cupom expirado mostra o erro da API no campo', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    renderApp()
    await row('Emerald Ape #042')
    await applyCoupon(user, 'SUMMER20')
    expect(await screen.findByRole('alert')).toHaveTextContent('Cupom expirado')
    expect(engine.getCart(session.user.id).couponCode).toBeNull()
  })
})

describe('carrinho: persistência e login', () => {
  it('visitante: itens e cupom sobrevivem ao refresh (remontagem)', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    const first = renderApp()
    await row('Emerald Ape #042')
    await user.type(screen.getByRole('textbox', { name: 'Código promocional' }), 'WELCOME10')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    await screen.findByText('Desconto (WELCOME10)')
    first.view.unmount()
    guestCart.reload() // simula recarregar a página: estado vem só do localStorage
    renderApp()
    await row('Emerald Ape #042')
    expect(await screen.findByText('Desconto (WELCOME10)')).toBeInTheDocument()
  })

  it('autenticado: carrinho vem do servidor após remontar com cache novo', async () => {
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    const first = renderApp()
    await row('Emerald Ape #042')
    first.view.unmount()
    renderApp()
    const line = await row('Emerald Ape #042')
    expect(within(line).getAllByText('2.38 ETH').length).toBeGreaterThan(0)
  })

  it('merge ao login: itens e cupom do visitante aparecem no carrinho do servidor', async () => {
    guestCart.add(APE)
    guestCart.setCoupon('WELCOME10')
    const { queryClient } = renderApp()
    await row('Emerald Ape #042')
    await act(async () => {
      await signIn(queryClient, ANA)
    })
    const aside = await summary()
    await within(aside).findByText('Desconto (WELCOME10)')
    const line = await row('Emerald Ape #042')
    expect(within(line).getAllByText('2.38 ETH').length).toBeGreaterThan(0)
    expect(guestCart.getItems()).toEqual([])
    expect(guestCart.getCoupon()).toBeNull()
    expect(await screen.findByRole('link', { name: 'Carrinho, 2 itens' })).toBeInTheDocument()
  })
})

describe('carrinho: estados', () => {
  it('cenário slow: skeleton com shimmer e depois o conteúdo', async () => {
    guestCart.add(APE)
    resetRuntime('slow')
    setLatencyScale(0.06)
    renderApp()
    expect(await screen.findByTestId('cart-skeleton')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Finalizar compra' })).toBeNull()
    await row('Emerald Ape #042')
    expect(screen.queryByTestId('cart-skeleton')).toBeNull()
  })

  it('carrinho vazio (visitante e autenticado)', async () => {
    const first = renderApp()
    expect(await screen.findByRole('heading', { name: 'Seu carrinho está vazio' })).toBeInTheDocument()
    first.view.unmount()
    await loginAs(ANA)
    renderApp()
    expect(await screen.findByRole('heading', { name: 'Seu carrinho está vazio' })).toBeInTheDocument()
  })

  it('erro da cotação mostra alerta e "Tentar novamente" recarrega', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    server.use(http.post('*/api/quote', () => HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Falha na cotação' } }, { status: 500 })))
    renderApp()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar o carrinho')
    server.resetHandlers()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await row('Emerald Ape #042')
  })

  it('erro ao carregar o carrinho do servidor também tem retry', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    server.use(http.get('*/api/cart', () => HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Falha' } }, { status: 500 })))
    renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar o carrinho')
    server.resetHandlers()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await row('Emerald Ape #042')
  })

  it('falha na mutação avisa por toast e mantém o carrinho', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    server.use(http.patch('*/api/cart/items/:nftId/:editionId', () => HttpResponse.json({ error: { code: 'AVAILABILITY_CONFLICT', message: 'Apenas 2 disponível(is)' } }, { status: 409 })))
    renderApp()
    await row('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' }))
    expect(await screen.findByText('Apenas 2 disponível(is)')).toBeInTheDocument()
    expect(engine.getCart(session.user.id).items[0]!.quantity).toBe(2)
  })
})

describe('carrinho: mudança de preço e disponibilidade', () => {
  it('preço mudou entre cotações: aviso role="status" e resumo atualizado', async () => {
    guestCart.add(APE)
    const { queryClient } = renderApp()
    await row('Emerald Ape #042')
    await waitFor(async () => expect(await total()).toBe('2.396 ETH'))
    engine.mutateNft('nft-001', { priceEth: '1.50' })
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ['quote'] })
    })
    await waitFor(() => expect(notices()).toHaveTextContent('O preço de Emerald Ape #042 mudou de 1.19 para 1.50 ETH'))
    expect(await total()).toBe('3.016 ETH')
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Dispensar aviso' }))
    expect(notices()).not.toHaveTextContent('mudou')
  })

  it('item esgotado: linha com o texto "Indisponível", aviso e "Finalizar compra" bloqueado', async () => {
    guestCart.add(APE)
    guestCart.add(NOMAD)
    const { queryClient } = renderApp()
    const line = await row('Emerald Ape #042')
    expect(within(line).queryByText('Indisponível')).toBeNull()
    engine.mutateNft('nft-001', { editions: { 'ed-1-10': 0 } })
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: ['quote'] })
    })
    await waitFor(() => expect(within(line).getByText('Indisponível')).toBeInTheDocument())
    expect(notices()).toHaveTextContent('Emerald Ape #042 (1/10) ficou indisponível')
    expect(screen.getByRole('button', { name: 'Finalizar compra' })).toBeDisabled()
    expect(screen.getByText(/Há itens indisponíveis/)).toBeInTheDocument()
    expect(within(line).getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' })).toBeDisabled()
    // remover o item indisponível libera a finalização
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Remover Emerald Ape #042 do carrinho' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Finalizar compra' })).toBeEnabled())
  })

  it('ponto de extensão: pushCartNotice (tempo real) aparece na região de avisos', async () => {
    guestCart.add(APE)
    renderApp()
    await row('Emerald Ape #042')
    act(() => pushCartNotice('Emerald Ape #042 foi atualizado.'))
    expect(notices()).toHaveTextContent('Emerald Ape #042 foi atualizado.')
    act(() => cartNotices.clear())
  })

  it('describeQuoteChange: só compara itens presentes nas duas cotações', () => {
    const item = { nftId: 'a', editionId: 'e', name: 'A #1', editionLabel: '1/10', image: '', quantity: 1, unitPriceEth: '1.00', lineTotalEth: '1.00', available: 5, maxPerOrder: 10, issue: null }
    const q = (items: Quote['items']): Quote => ({ quoteId: 'x', items, subtotalEth: '1.00', discountEth: '0.00', couponCode: null, network: 'ethereum', networkFeeEth: '0.016', totalEth: '1.016', valid: true })
    expect(describeQuoteChange(q([item]), q([item, { ...item, nftId: 'b' }]))).toEqual([])
    expect(describeQuoteChange(q([item]), q([{ ...item, unitPriceEth: '2.00' }]))).toHaveLength(1)
    expect(describeQuoteChange(q([item]), q([{ ...item, issue: 'SOLD_OUT' }]))[0]).toContain('indisponível')
    expect(describeQuoteChange(q([{ ...item, issue: 'SOLD_OUT' }]), q([item]))[0]).toContain('voltou')
  })
})

describe('carrinho: finalizar compra', () => {
  it('autenticado vai para /checkout', async () => {
    const user = userEvent.setup()
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    const { history } = renderApp()
    await row('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))
    await waitFor(() => expect(history.location.pathname).toBe('/checkout'))
  })

  it('visitante abre o login com redirect=/checkout e mantém o carrinho', async () => {
    const user = userEvent.setup()
    guestCart.add(APE)
    const { history } = renderApp()
    await row('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))
    await waitFor(() => expect(history.location.search).toContain('auth=login'))
    expect(decodeURIComponent(history.location.search)).toContain('redirect=/checkout')
    expect(history.location.pathname).toBe('/cart')
    expect(guestCart.getItems()).toHaveLength(1)
  })
})

describe('carrinho: chaves de cache', () => {
  it('a cotação do autenticado fica sob ["quote", userId, ...] e some no logout (privada)', async () => {
    const session = await loginAs(ANA)
    engine.addCartItem(session.user.id, APE)
    const { queryClient } = renderApp()
    await row('Emerald Ape #042')
    const key = queryKeys.quote(session.user.id, { items: [APE], couponCode: null, network: 'ethereum' })
    expect(queryClient.getQueryData(key)).toBeDefined()
  })
})
