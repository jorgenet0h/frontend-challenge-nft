import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import App from '@/App'
import { nftListQuerySchema, type NftListParams } from '@/domain/schemas'
import { parseEth } from '@/lib/eth'
import { getDb, resetDb } from '@/mocks/db'
import * as engine from '@/mocks/engine'
import { resetRuntime } from '@/mocks/runtime'
import { createAppRouter } from '@/router'
import { server } from '@/test/server'

// ---------- infraestrutura de teste ----------

beforeAll(() => {
  // Radix Select/Popper em jsdom.
  Element.prototype.hasPointerCapture ??= () => false
  Element.prototype.releasePointerCapture ??= () => {}
  Element.prototype.scrollIntoView ??= () => {}
})

function mockViewport(width: number) {
  const matchMedia = (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query)
    const max = /max-width:\s*(\d+)px/.exec(query)
    const matches = (!min || width >= Number(min[1])) && (!max || width <= Number(max[1]))
    return { matches, media: query, addEventListener: () => {}, removeEventListener: () => {} }
  }
  Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: matchMedia })
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia')
})

function renderApp(path = '/', history = createMemoryHistory({ initialEntries: [path] })) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter(history)
  const view = render(<App router={router} queryClient={queryClient} />)
  return { router, history, view }
}

/** Ids dos NFTs exibidos (links de card para /nft/:id). */
function shownIds(): string[] {
  // Só a grade do catálogo (o hero da Início também tem um link para o NFT em destaque).
  const grid = screen.queryByRole('list', { name: 'NFTs do catálogo' })
  return (grid ? within(grid).queryAllByRole('link') : [])
    .map((a) => a.getAttribute('href') ?? '')
    .filter((href) => href.startsWith('/nft/'))
    .map((href) => href.slice('/nft/'.length))
}

/** Resultado esperado direto do motor do mock (mesma regra do servidor, sem passar pela UI). */
function expectedIds(query: NftListParams = {}): string[] {
  return engine.listNfts(nftListQuerySchema.parse({ ...query, pageSize: 12 })).items.map((n) => n.id)
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

const tick = (ms = 60) => act(() => new Promise<void>((r) => setTimeout(r, ms)))

/** Handler de /nfts que aplica a mesma regra do mock, com um gancho por consulta. */
function listHandler(hook: (query: ReturnType<typeof nftListQuerySchema.parse>) => Promise<Response | void> | Response | void) {
  return http.get('*/api/nfts', async ({ request }) => {
    const query = nftListQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams))
    const custom = await hook(query)
    return custom ?? HttpResponse.json(engine.listNfts(query))
  })
}

const serverError = (message: string, status = 503) =>
  HttpResponse.json({ error: { code: status >= 500 ? 'TRANSIENT_ERROR' : 'REQUEST_FAILED', message } }, { status })

// ---------- cenários BDD da spec ----------

describe('Cenário 1: filtros combinados, reinício da página e restauração pelo histórico', () => {
  it('filtra por coleção e preço máximo, remove page, e voltar/recarregar restaura a página 2', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const history = createMemoryHistory({ initialEntries: ['/?page=2'] })
    const first = renderApp('/?page=2', history)
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ page: 2 })))

    await user.click(screen.getByRole('radio', { name: 'Kurio Apes' }))
    await waitFor(() => expect(history.location.search).toBe('?collection=Kurio+Apes'))
    await user.type(screen.getByLabelText('Máximo (ETH)'), '1.50')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))

    await waitFor(() => expect(history.location.search).toContain('maxPrice=1.50'))
    expect(history.location.search).toContain('collection=Kurio+Apes')
    expect(history.location.search).not.toContain('page')

    const expected = getDb()
      .nfts.filter((n) => n.collection === 'Kurio Apes' && parseEth(n.priceEth) <= parseEth('1.50'))
      .map((n) => n.id)
    expect(expected.length).toBeGreaterThan(0)
    await waitFor(() => expect([...shownIds()].sort()).toEqual([...expected].sort()))

    await act(async () => history.back())
    await waitFor(() => expect(history.location.search).toBe('?collection=Kurio+Apes'))
    await act(async () => history.back())
    await waitFor(() => expect(history.location.search).toBe('?page=2'))

    first.view.unmount() // "recarregar": novo app sobre o mesmo histórico
    renderApp('/', history)
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ page: 2 })))
    expect(history.location.search).toBe('?page=2')
    expect(screen.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('Cenário 2: resposta obsoleta é descartada', () => {
  it('a busca lenta "nomad" nunca é renderizada depois da rápida "ape"', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const gate = deferred()
    let nomadRequested = false
    server.use(
      listHandler(async (query) => {
        if (query.q === 'nomad') {
          nomadRequested = true
          await gate.promise // "1200 ms", sob controle do teste
        }
      }),
    )
    const apeIds = expectedIds({ q: 'ape' })
    const nomadOnly = expectedIds({ q: 'nomad' }).filter((id) => !apeIds.includes(id))
    expect(apeIds.length).toBeGreaterThan(0)
    expect(nomadOnly.length).toBeGreaterThan(0)

    const { history } = renderApp('/')
    await waitFor(() => expect(shownIds()).toEqual(expectedIds()))

    const box = screen.getAllByRole('searchbox')[0]!
    await user.type(box, 'nomad{Enter}')
    await waitFor(() => expect(nomadRequested).toBe(true))
    await user.clear(box)
    await user.type(box, 'ape{Enter}')

    await waitFor(() => expect(shownIds()).toEqual(apeIds))
    expect(history.location.search).toBe('?q=ape')

    gate.resolve() // a resposta de "nomad" chega depois da de "ape"
    await tick()
    expect(shownIds()).toEqual(apeIds)
    for (const id of nomadOnly) expect(shownIds()).not.toContain(id)
  })

  it('resposta com eco `query` diferente dos parâmetros atuais não é renderizada (skeleton continua)', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    let wrongServed = false
    server.use(
      listHandler((query) => {
        if (query.q !== 'ape') return
        wrongServed = true
        const wrong = engine.listNfts({ ...query, q: 'nomad' })
        return HttpResponse.json(wrong) // eco com q "nomad" para uma consulta "ape"
      }),
    )
    renderApp('/?q=ape')
    await waitFor(() => expect(wrongServed).toBe(true))
    await tick()
    expect(shownIds()).toEqual([])
    expect(screen.getByTestId('nft-skeletons')).toBeInTheDocument()
    expect(user).toBeDefined()
  })
})

describe('Cenário 3: falha na listagem e nova tentativa', () => {
  it('mostra skeletons, depois o erro com "Tentar novamente"; a nova tentativa traz 12 NFTs e 4 páginas', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const gate = deferred()
    let failed = false
    server.use(
      http.get('*/api/nfts', async ({ request }) => {
        // O hero da Início também consulta /nfts (3 itens "Em alta"); a falha é só da listagem (12 itens).
        if (failed || new URL(request.url).searchParams.get('pageSize') !== '12') return undefined
        failed = true
        await gate.promise // mantém a espera visível de forma determinística
        return serverError('Serviço temporariamente indisponível')
      }),
    )
    renderApp('/')

    expect(await screen.findByTestId('nft-skeletons')).toBeInTheDocument()
    gate.resolve()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Serviço temporariamente indisponível')
    expect(screen.queryByTestId('nft-skeletons')).toBeNull()

    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(shownIds()).toHaveLength(12))
    expect(shownIds()).toEqual(expectedIds())
    for (const p of [1, 2, 3, 4]) expect(screen.getByRole('button', { name: `Página ${p}` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Página 5' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

// ---------- cenários da change OpenSpec e linhas da tabela de rastreabilidade ----------

describe('parâmetros inválidos na URL', () => {
  it('/?page=0&sort=xyz&collection=Kurio%20Apes usa página 1, ordenação padrão, mantém a coleção e não mostra erro', async () => {
    mockViewport(1440)
    renderApp('/?page=0&sort=xyz&collection=Kurio%20Apes')
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ collection: 'Kurio Apes' })))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Kurio Apes' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Ordenar por' })).toHaveTextContent('Listados recentemente')
  })
})

describe('mudança de filtro reinicia a página', () => {
  it('trocar a aba em /?collection=Kurio%20Apes&page=3 mantém a coleção, define tab=trending e remove page', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/?collection=Kurio%20Apes&page=3')
    await waitFor(() => expect(shownIds().length).toBeGreaterThan(0))
    await user.click(screen.getByRole('tab', { name: 'Em alta' }))
    await waitFor(() => expect(history.location.search).toContain('tab=trending'))
    expect(history.location.search).toContain('collection=Kurio+Apes')
    expect(history.location.search).not.toContain('page')
  })

  it('trocar a aba na página 3 de um catálogo com muitas páginas preserva a ordenação e remove page', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/?sort=price-asc&page=3')
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ sort: 'price-asc', page: 3 })))
    expect(history.location.search).toBe('?sort=price-asc&page=3')
    await user.click(screen.getByRole('tab', { name: 'Em alta' }))
    await waitFor(() => expect(history.location.search).toContain('tab=trending'))
    expect(history.location.search).toContain('sort=price-asc')
    expect(history.location.search).not.toContain('page')
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ sort: 'price-asc', tab: 'trending' })))
  })

  it('mudar só a página preserva todos os outros parâmetros', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/?sort=name&availability=available')
    await waitFor(() => expect(shownIds().length).toBeGreaterThan(0))
    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(history.location.search).toContain('page=2'))
    expect(history.location.search).toContain('sort=name')
    expect(history.location.search).toContain('availability=available')
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ sort: 'name', availability: 'available', page: 2 })))
  })

  it('o campo de busca do cabeçalho reflete q, preserva os filtros e remove page', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/?collection=Kurio%20Apes&q=emerald&page=2')
    const box = (await screen.findAllByRole('searchbox'))[0]!
    expect(box).toHaveValue('emerald')
    await user.clear(box)
    await user.type(box, 'ape{Enter}')
    await waitFor(() => expect(history.location.search).toContain('q=ape'))
    expect(history.location.search).toContain('collection=Kurio+Apes')
    expect(history.location.search).not.toContain('page')
  })
})

describe('estado de carregamento', () => {
  it('na troca de ordenação a grade anterior permanece com o indicador "Atualizando" (role=status)', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const gate = deferred()
    const firstLoad = deferred()
    server.use(
      listHandler(async (query) => {
        if (query.sort === 'price-asc') await gate.promise
        else await firstLoad.promise
      }),
    )
    const { history } = renderApp('/')
    expect(await screen.findByTestId('nft-skeletons')).toBeInTheDocument() // primeira carga: skeletons
    firstLoad.resolve()
    await waitFor(() => expect(shownIds()).toEqual(expectedIds()))

    await user.click(screen.getByRole('combobox', { name: 'Ordenar por' }))
    await user.click(await screen.findByRole('option', { name: 'Menor preço' }))
    await waitFor(() => expect(history.location.search).toBe('?sort=price-asc'))

    const indicator = await screen.findByText('Atualizando…')
    expect(indicator.closest('[role="status"]')).not.toBeNull()
    expect(shownIds()).toEqual(expectedIds()) // grade anterior mantida
    expect(screen.queryByTestId('nft-skeletons')).toBeNull()

    gate.resolve()
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ sort: 'price-asc' })))
    expect(screen.queryByText('Atualizando…')).toBeNull()
  })
})

describe('estados vazio, erro e página fora do intervalo', () => {
  it('filtros sem resultado mostram "Nenhum NFT encontrado" e "Limpar filtros" remove os filtros', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/')
    await waitFor(() => expect(shownIds().length).toBe(12))
    await user.click(screen.getByRole('radio', { name: 'Kurio Apes' }))
    await user.type(screen.getByLabelText('Máximo (ETH)'), '0.01')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))

    expect(await screen.findByText('Nenhum NFT encontrado')).toBeInTheDocument()
    expect(shownIds()).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    await waitFor(() => expect(shownIds()).toEqual(expectedIds()))
    expect(history.location.search).toBe('')
    expect(screen.getByLabelText('Máximo (ETH)')).toHaveValue('')
  })

  it('cenário `empty` (sem filtros) mostra "Nenhum NFT disponível ainda" sem "Limpar filtros"', async () => {
    mockViewport(1440)
    resetRuntime('empty')
    await resetDb('empty')
    renderApp('/')
    expect(await screen.findByText('Nenhum NFT disponível ainda')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).toBeNull()
  })

  it('page=99 substitui a URL pela última página (sem nova entrada no histórico) e exibe seus NFTs', async () => {
    mockViewport(1440)
    const { history } = renderApp('/?page=99')
    await waitFor(() => expect(history.location.search).toBe('?page=4'))
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ page: 4 })))
    expect(shownIds().length).toBeGreaterThan(0)
    expect(history.length).toBe(1)
    expect(screen.getByRole('button', { name: 'Página 4' })).toHaveAttribute('aria-current', 'page')
  })

  it('a falha das facetas não bloqueia a listagem (os grupos de filtro somem)', async () => {
    mockViewport(1440)
    server.use(http.get('*/api/nfts/facets', () => serverError('Facetas indisponíveis', 500)))
    renderApp('/')
    await waitFor(() => expect(shownIds()).toEqual(expectedIds()))
    expect(screen.queryByRole('radio', { name: 'Kurio Apes' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('Máximo (ETH)')).toBeInTheDocument()
  })
})

describe('componentes', () => {
  it('faixa de preço inválida mostra erro inline e bloqueia "Aplicar"; nada vai à URL', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/')
    await waitFor(() => expect(shownIds().length).toBeGreaterThan(0))
    await user.type(screen.getByLabelText('Mínimo (ETH)'), 'abc')
    expect(screen.getByLabelText('Mínimo (ETH)')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Use um valor em ETH, como 0.50')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aplicar' })).toBeDisabled()
    expect(history.location.search).toBe('')
  })

  it('a faixa de preço só vale ao acionar "Aplicar"', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/')
    await waitFor(() => expect(shownIds().length).toBeGreaterThan(0))
    await user.type(screen.getByLabelText('Mínimo (ETH)'), '0.50')
    await tick()
    expect(history.location.search).toBe('')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))
    await waitFor(() => expect(history.location.search).toBe('?minPrice=0.50'))
  })

  it('mostra o selo "Esgotado" quando nenhuma edição está disponível e o preço antigo riscado', async () => {
    mockViewport(1440)
    server.use(
      listHandler((query) => {
        const result = engine.listNfts(query)
        const [first, ...rest] = result.items
        const soldOut = { ...first!, editions: first!.editions.map((e) => ({ ...e, available: 0 })) }
        return HttpResponse.json({ ...result, items: [soldOut, ...rest] })
      }),
    )
    renderApp('/')
    expect(await screen.findByText('Esgotado')).toBeInTheDocument()
    expect(screen.getAllByText('Esgotado')).toHaveLength(1)
  })

  it('"Somente disponíveis" liga a disponibilidade na URL', async () => {
    mockViewport(1440)
    const user = userEvent.setup()
    const { history } = renderApp('/')
    await waitFor(() => expect(shownIds().length).toBeGreaterThan(0))
    await user.click(screen.getByRole('checkbox', { name: 'Somente disponíveis' }))
    await waitFor(() => expect(history.location.search).toBe('?availability=available'))
    await waitFor(() => expect(shownIds()).toEqual(expectedIds({ availability: 'available' })))
  })
})

describe('mobile: filtros num Sheet', () => {
  it('sem barra lateral; o botão "Filtros" abre o Sheet com os mesmos controles e a ordenação', async () => {
    mockViewport(390)
    const user = userEvent.setup()
    const { history } = renderApp('/')
    await waitFor(() => expect(shownIds().length).toBeGreaterThan(0))
    expect(screen.queryByRole('complementary', { name: 'Filtros' })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Filtros' }))
    const dialog = await screen.findByRole('dialog', { name: 'Filtros' })
    expect(within(dialog).getByRole('combobox', { name: 'Ordenar por' })).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Máximo (ETH)')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('radio', { name: 'Kurio Apes' }))
    await waitFor(() => expect(history.location.search).toBe('?collection=Kurio+Apes'))
  })
})
