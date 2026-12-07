import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { guestCart } from '@/lib/guest-cart'
import { queryKeys } from '@/lib/query-keys'
import { getDb } from '@/mocks/db'
import * as engine from '@/mocks/engine'
import { resetRuntime, failNext, setLatencyScale } from '@/mocks/runtime'
import { createAppRouter } from '@/router'
import { ANA, loginAs } from '@/test/helpers'
import { server } from '@/test/server'
import { clampQuantity, defaultEdition, maxQuantity } from './quantidade'

function renderApp(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const history = createMemoryHistory({ initialEntries: [path] })
  const router = createAppRouter(history)
  render(<App router={router} queryClient={queryClient} />)
  return { history, queryClient }
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

const heading = (name: string) => screen.findByRole('heading', { level: 1, name })
/** O seed já traz favoritos para a Ana; os testes partem de uma lista vazia. */
function clearFavorites(userId: string) {
  for (const id of engine.listFavorites(userId).nftIds) engine.removeFavorite(userId, id)
}
const fullFavorite = () => screen.getByRole('button', { name: 'Favorito' })

describe('detalhe: carregamento e acesso direto', () => {
  it('acesso direto mostra nome, preço, coleção, atributos, edições e galeria com alt', async () => {
    renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    expect(screen.getAllByText('1.19 ETH').length).toBeGreaterThan(0)
    expect(screen.getByText('Kurio Apes')).toBeInTheDocument()
    expect(screen.getByText('Óculos, Esmeralda, Raro')).toBeInTheDocument()
    const radios = within(screen.getByRole('radiogroup', { name: 'Edição' })).getAllByRole('radio')
    expect(radios.map((r) => r.textContent)).toEqual(['1/1', '1/10', '1/50'])
    expect(radios[2]).toBeChecked() // 1/50 vem selecionada, como no Figma
    expect(screen.getByRole('img', { name: 'Emerald Ape #042' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Ver imagem \d de Emerald Ape$/ })).toHaveLength(4)
  })

  it('exibe o preço antigo quando existe (Neon Vessel #552)', async () => {
    renderApp('/nft/nft-003')
    await heading('Neon Vessel #552')
    expect(screen.getByText('2.29 ETH')).toBeInTheDocument()
  })

  it('cenário slow: mostra o skeleton e depois o conteúdo', async () => {
    resetRuntime('slow')
    setLatencyScale(0.06)
    renderApp('/nft/nft-001')
    expect(await screen.findByTestId('detalhe-skeleton')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull()
    await heading('Emerald Ape #042')
    expect(screen.queryByTestId('detalhe-skeleton')).toBeNull()
  })

  it('NFT inexistente mostra 404 amigável com link de volta', async () => {
    renderApp('/nft/nao-existe')
    await heading('NFT não encontrado')
    expect(screen.getByRole('link', { name: 'Voltar ao catálogo' })).toHaveAttribute('href', '/')
  })

  it('falha do servidor mostra erro com "Tentar novamente", que recarrega', async () => {
    const user = userEvent.setup()
    server.use(
      http.get('*/api/nfts/:id', () =>
        HttpResponse.json({ error: { code: 'TRANSIENT_ERROR', message: 'Serviço indisponível' } }, { status: 503 }),
      ),
    )
    renderApp('/nft/nft-001')
    const alert = await screen.findByRole('alert', {}, { timeout: 4000 })
    expect(alert).toHaveTextContent('Não foi possível carregar o NFT')
    server.resetHandlers()
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    await heading('Emerald Ape #042')
  })
})

describe('detalhe: edição e quantidade', () => {
  it('edição esgotada fica desabilitada com o texto "esgotada" (não só cor)', async () => {
    const soldOutEdition = getDb().nfts.find((n) => n.editions[0]!.available === 0 && n.editions[2]!.available > 0)!
    renderApp(`/nft/${soldOutEdition.id}`)
    await heading(`${soldOutEdition.name} #${String(soldOutEdition.number).padStart(3, '0')}`)
    const one = screen.getByRole('radio', { name: /^1\/1 esgotada$/ })
    expect(one).toBeDisabled()
    expect(one).toHaveTextContent('esgotada')
  })

  it('NFT com todas as edições esgotadas desabilita a compra e explica', async () => {
    const all = getDb().nfts.find((n) => n.editions.every((e) => e.available === 0))!
    renderApp(`/nft/${all.id}`)
    await heading(`${all.name} #${String(all.number).padStart(3, '0')}`)
    expect(screen.getByRole('button', { name: /^Comprar/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Adicionar ao carrinho' })).toBeDisabled()
    expect(screen.getByText('Todas as edições deste NFT estão esgotadas.')).toBeInTheDocument()
  })

  it('respeita o limite por pedido (10) e a disponibilidade da edição (1/1 permite só 1)', async () => {
    const user = userEvent.setup()
    renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    const plus = screen.getByRole('button', { name: 'Aumentar quantidade' })
    for (let i = 0; i < 15; i += 1) if (!plus.hasAttribute('disabled')) await user.click(plus)
    expect(screen.getByLabelText('Quantidade selecionada')).toHaveTextContent('10')
    expect(plus).toBeDisabled()

    await user.click(screen.getByRole('radio', { name: '1/1' }))
    expect(screen.getByLabelText('Quantidade selecionada')).toHaveTextContent('1')
    expect(plus).toBeDisabled()
  })

  it('regras puras de quantidade', () => {
    const nft = getDb().nfts[0]!
    expect(defaultEdition(nft)?.label).toBe('1/50')
    expect(maxQuantity(nft, nft.editions[1], 0)).toBe(10)
    expect(maxQuantity(nft, nft.editions[1], 4)).toBe(6)
    expect(maxQuantity(nft, undefined)).toBe(0)
    expect(clampQuantity(99, 3)).toBe(3)
    expect(clampQuantity(0, 3)).toBe(1)
  })
})

describe('detalhe: compra', () => {
  it('visitante: "Comprar" grava no carrinho local e navega para /cart', async () => {
    const user = userEvent.setup()
    const { history } = renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Aumentar quantidade' }))
    await user.click(screen.getByRole('button', { name: /^Comprar/ }))
    await waitFor(() => expect(history.location.pathname).toBe('/cart'))
    expect(guestCart.getItems()).toEqual([{ nftId: 'nft-001', editionId: 'ed-1-50', quantity: 2 }])
  })

  it('autenticado: "Adicionar ao carrinho" usa a API e permanece na página', async () => {
    const user = userEvent.setup()
    await loginAs(ANA)
    const { history } = renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Adicionar ao carrinho' }))
    await waitFor(() => expect(engine.getCart(getDb().users.find((u) => u.email === ANA.email)!.id).items).toHaveLength(1))
    expect(history.location.pathname).toBe('/nft/nft-001')
  })
})

describe('detalhe: itens fora de escopo', () => {
  it('"Compartilhar" avisa "Indisponível nesta demonstração" sem simular sucesso', async () => {
    const user = userEvent.setup()
    renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await user.click(screen.getByRole('button', { name: 'Compartilhar no LinkedIn' }))
    expect(await screen.findByText('Indisponível nesta demonstração')).toBeInTheDocument()
  })
})

describe('favoritos', () => {
  it('visitante é levado ao login com redirect para a página e nada é chamado na API', async () => {
    const user = userEvent.setup()
    let apiCalls = 0
    server.use(http.put('*/api/favorites/:id', () => (apiCalls += 1, HttpResponse.json({ nftIds: [] }))))
    const { history } = renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await user.click(fullFavorite())
    await waitFor(() => expect(history.location.search).toContain('auth=login'))
    expect(new URLSearchParams(history.location.search).get('redirect')).toBe('/nft/nft-001')
    expect(apiCalls).toBe(0)
  })

  it('autenticado: atualização otimista imediata, persistida no servidor e na chave do usuário', async () => {
    const user = userEvent.setup()
    const { user: me } = await loginAs(ANA)
    clearFavorites(me.id)
    const gate = deferred()
    server.use(
      http.put('*/api/favorites/:id', async ({ params }) => {
        await gate.promise
        return HttpResponse.json(engine.addFavorite(me.id, String(params.id)))
      }),
    )
    const { queryClient } = renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.favorites(me.id))).toEqual({ nftIds: [] }))
    expect(fullFavorite()).toHaveAttribute('aria-pressed', 'false')

    await user.click(fullFavorite())
    // a requisição ainda está retida: o estado já mudou
    expect(fullFavorite()).toHaveAttribute('aria-pressed', 'true')
    expect(queryClient.getQueryData(queryKeys.favorites(me.id))).toEqual({ nftIds: ['nft-001'] })
    expect(engine.listFavorites(me.id).nftIds).toEqual([])

    gate.resolve()
    await waitFor(() => expect(engine.listFavorites(me.id).nftIds).toEqual(['nft-001']))
    expect(fullFavorite()).toHaveAttribute('aria-pressed', 'true')
  })

  it('falha no servidor: reverte (rollback) e anuncia o erro', async () => {
    const user = userEvent.setup()
    const { user: me } = await loginAs(ANA)
    clearFavorites(me.id)
    const gate = deferred()
    server.use(
      http.put('*/api/favorites/:id', async () => {
        await gate.promise
        return HttpResponse.json({ error: { code: 'TRANSIENT_ERROR', message: 'Falha temporária' } }, { status: 503 })
      }),
    )
    const { queryClient } = renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await waitFor(() => expect(queryClient.getQueryData(queryKeys.favorites(me.id))).toBeDefined())

    await user.click(fullFavorite())
    expect(fullFavorite()).toHaveAttribute('aria-pressed', 'true') // otimista
    gate.resolve()

    await waitFor(() => expect(fullFavorite()).toHaveAttribute('aria-pressed', 'false'))
    expect(queryClient.getQueryData(queryKeys.favorites(me.id))).toEqual({ nftIds: [] })
    expect((await screen.findAllByText(/A alteração foi desfeita/)).length).toBeGreaterThan(0)
    expect(engine.listFavorites(me.id).nftIds).toEqual([])
  })

  it('failNext (rede) também reverte, e desfavoritar um item existente funciona', async () => {
    const user = userEvent.setup()
    const { user: me } = await loginAs(ANA)
    clearFavorites(me.id)
    engine.addFavorite(me.id, 'nft-001')
    renderApp('/nft/nft-001')
    await heading('Emerald Ape #042')
    await waitFor(() => expect(fullFavorite()).toHaveAttribute('aria-pressed', 'true'))

    failNext('network', { match: '/favorites/', method: 'DELETE' })
    await user.click(fullFavorite())
    await waitFor(() => expect(screen.queryAllByText(/A alteração foi desfeita/).length).toBeGreaterThan(0))
    expect(fullFavorite()).toHaveAttribute('aria-pressed', 'true')

    await user.click(fullFavorite())
    await waitFor(() => expect(fullFavorite()).toHaveAttribute('aria-pressed', 'false'))
    await waitFor(() => expect(engine.listFavorites(me.id).nftIds).toEqual([]))
  })

  it('o coração do card do catálogo reflete o favorito do usuário', async () => {
    const { user: me } = await loginAs(ANA)
    clearFavorites(me.id)
    engine.addFavorite(me.id, 'nft-002')
    renderApp('/')
    const heart = await screen.findByRole('button', { name: 'Favoritar Sage Nomad' })
    await waitFor(() => expect(heart).toHaveAttribute('aria-pressed', 'true'))
    expect(screen.getByRole('button', { name: 'Favoritar Emerald Ape' })).toHaveAttribute('aria-pressed', 'false')
  })
})
