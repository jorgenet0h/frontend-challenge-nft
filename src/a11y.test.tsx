import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import indexHtml from '../index.html?raw'
import { createAppRouter } from '@/router'
import { ANA, loginAs } from '@/test/helpers'

function renderApp(path = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))
  render(<App router={router} queryClient={queryClient} />)
  return router
}

describe('document.title por rota', () => {
  it.each([
    ['/', 'Kurio | Marketplace de NFTs'],
    ['/cart', 'Carrinho | Kurio'],
    ['/rota-que-nao-existe', 'Página não encontrada | Kurio'],
  ])('%s -> %s', async (path, title) => {
    renderApp(path)
    await waitFor(() => expect(document.title).toBe(title))
  })

  it('detalhe usa o nome do NFT; privadas usam o nome da tela', async () => {
    renderApp('/nft/nft-001')
    await waitFor(() => expect(document.title).toBe('Emerald Ape #042 | Kurio'))
  })

  it('/checkout, /profile e /wallets (logado)', async () => {
    await loginAs(ANA)
    const router = renderApp('/checkout')
    await waitFor(() => expect(document.title).toBe('Pagamento | Kurio'))
    await act(() => router.navigate({ to: '/profile' }))
    await waitFor(() => expect(document.title).toBe('Perfil do colecionador | Kurio'))
    await act(() => router.navigate({ to: '/wallets' }))
    await waitFor(() => expect(document.title).toBe('Carteiras | Kurio'))
  })

  it('NFT inexistente: título de não encontrado', async () => {
    renderApp('/nft/nft-inexistente')
    await waitFor(() => expect(document.title).toBe('NFT não encontrado | Kurio'))
  })
})

describe('landmarks, skip link e troca de rota', () => {
  it('tem banner, navegação principal, main e rodapé; o skip link é o primeiro foco e leva ao main', async () => {
    const user = userEvent.setup()
    renderApp('/')
    expect(await screen.findByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'conteudo')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()

    await user.tab()
    const skip = screen.getByRole('link', { name: 'Pular para o conteúdo' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#conteudo')
  })

  it('o idioma da página é pt-BR (index.html)', () => {
    expect(indexHtml).toMatch(/<html lang="pt-BR">/)
  })

  it('trocar de rota move o foco para o main e anuncia o novo título', async () => {
    const router = renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    await act(() => router.navigate({ to: '/cart' }))
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
    expect(screen.getByTestId('route-announcer')).toHaveTextContent('Carrinho | Kurio')
  })

  it('mudar só a query (filtros) não rouba o foco', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('list', { name: 'NFTs do catálogo' })
    const tab = screen.getByRole('tab', { name: 'Em alta' })
    await user.click(tab)
    await waitFor(() => expect(screen.getByRole('tab', { name: 'Em alta' })).toHaveAttribute('aria-selected', 'true'))
    await new Promise((r) => setTimeout(r, 120))
    expect(screen.getByRole('main')).not.toHaveFocus()
  })
})

describe('foco em diálogos', () => {
  it('o modal de login recebe o foco no 1º campo, prende o Tab e devolve o foco ao "Entrar" ao fechar com Esc', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    const header = screen.getByRole('banner')
    const entrar = within(header).getByRole('button', { name: 'Entrar' })
    await user.click(entrar)

    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
    for (let i = 0; i < 12; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(within(header).getByRole('button', { name: 'Entrar' })).toHaveFocus()
  })

  it('erro de campo fica associado: aria-invalid e aria-describedby apontam para a mensagem', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=login')
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getAllByRole('button', { name: 'Entrar' }).at(-1)!)
    const email = within(dialog).getByLabelText('E-mail')
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    const describedBy = email.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    expect(document.getElementById(describedBy!)?.textContent?.length).toBeGreaterThan(0)
  })
})
