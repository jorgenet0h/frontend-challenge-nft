import { QueryClient } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { createAppRouter } from '@/router'
import { server } from '@/test/server'
import * as engine from '@/mocks/engine'
import { nftListQuerySchema } from '@/domain/schemas'

function renderHome() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter(createMemoryHistory({ initialEntries: ['/'] }))
  return render(<App router={router} queryClient={queryClient} />)
}

const trending = () => engine.listNfts(nftListQuerySchema.parse({ tab: 'trending', sort: 'recent', pageSize: 3 })).items

describe('Início completa (fatia home)', () => {
  it('tem um único h1 (hero) e o destaque vem da API, com alt e link para o detalhe', async () => {
    renderHome()
    expect(await screen.findByRole('heading', { level: 1, name: /Seja dono do futuro da arte digital/i })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)

    const featured = trending()[0]
    const hero = screen.getByRole('region', { name: /Seja dono do futuro/i })
    const img = await within(hero).findByRole('img', { name: new RegExp(featured.name) })
    expect(img).toHaveAttribute('fetchpriority', 'high')
    expect(img).toHaveAttribute('width', '450')
    expect(img.closest('a')).toHaveAttribute('href', `/nft/${featured.id}`)
  })

  it('os pontos do hero alternam o NFT em destaque (estado em aria-pressed)', async () => {
    const user = userEvent.setup()
    renderHome()
    const items = trending()
    const hero = await screen.findByRole('region', { name: /Seja dono do futuro/i })
    await within(hero).findByRole('img', { name: new RegExp(items[0].name) })

    const dots = within(hero).getAllByRole('button', { name: /^Destaque \d de 3/ })
    expect(dots).toHaveLength(3)
    expect(dots[0]).toHaveAttribute('aria-pressed', 'true')
    await user.click(dots[1])
    expect(dots[1]).toHaveAttribute('aria-pressed', 'true')
    expect(within(hero).getByRole('img', { name: new RegExp(`${items[1].name} #${String(items[1].number).padStart(3, '0')}`) })).toBeInTheDocument()
  })

  it('sem NFTs em alta mostra mensagem (sem dados fictícios)', async () => {
    server.use(
      http.get('*/api/nfts', ({ request }) => {
        const url = new URL(request.url)
        if (url.searchParams.get('tab') !== 'trending') return undefined
        return HttpResponse.json(engine.listNfts(nftListQuerySchema.parse({ q: 'zzzz-nada', pageSize: 3 })))
      }),
    )
    renderHome()
    expect(await screen.findByText('Nenhum NFT em destaque no momento.')).toBeInTheDocument()
  })

  it('promos e blog renderizam e seus botões avisam "Indisponível nesta demonstração" sem simular sucesso', async () => {
    const user = userEvent.setup()
    renderHome()
    expect(await screen.findByRole('heading', { level: 2, name: 'Diário da Cunhagem' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4)

    await user.click(screen.getAllByRole('button', { name: /^Explorar/ })[0])
    expect(await screen.findByText('Indisponível nesta demonstração')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: /^Ler mais/ })[0])
    expect(screen.getAllByText('Indisponível nesta demonstração').length).toBeGreaterThan(0)
  })

  it('imagens abaixo da dobra são lazy e têm dimensões fixas (sem CLS)', async () => {
    renderHome()
    const blog = await screen.findByRole('region', { name: 'Diário da Cunhagem' })
    for (const img of within(blog).getAllByRole('img')) {
      expect(img).toHaveAttribute('loading', 'lazy')
      expect(img).toHaveAttribute('width')
      expect(img).toHaveAttribute('height')
    }
  })
})
