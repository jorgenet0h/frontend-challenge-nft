import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import { sessionStore } from '@/api/session-store'
import App from '@/App'
import { guestCart } from '@/lib/guest-cart'
import { resetRuntime } from '@/mocks/runtime'
import { createAppRouter } from '@/router'
import { ANA, loginAs } from '@/test/helpers'

function renderApp(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))
  render(<App router={router} queryClient={queryClient} />)
  return { router }
}

const dialog = () => screen.findByRole('dialog')
type User = ReturnType<typeof userEvent.setup>

/** No desktop o rótulo da aba e o do botão de envio coincidem; o envio é sempre o último. */
const submitButton = (d: ReturnType<typeof within>, name: string) => d.getAllByRole('button', { name }).at(-1)!

async function fillLogin(user: User, d: ReturnType<typeof within>, creds = ANA) {
  await user.type(d.getByLabelText('E-mail'), creds.email)
  await user.type(d.getByLabelText('Senha'), creds.password)
  await user.click(submitButton(d, 'Entrar'))
}

describe('modal de login', () => {
  it('valida no cliente e associa erros aos campos (aria-invalid/aria-describedby)', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=login')
    const d = within(await dialog())
    await user.click(submitButton(d, 'Entrar'))

    const email = d.getByLabelText('E-mail')
    const password = d.getByLabelText('Senha')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById(email.getAttribute('aria-describedby')!)).toHaveTextContent('E-mail inválido')
    expect(document.getElementById(password.getAttribute('aria-describedby')!)).toHaveTextContent('Informe a senha')
  })

  it('mostra e oculta a senha', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=login')
    const d = within(await dialog())
    const password = d.getByLabelText('Senha')
    expect(password).toHaveAttribute('type', 'password')
    await user.click(d.getByRole('button', { name: 'Mostrar senha' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(d.getByRole('button', { name: 'Ocultar senha' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('credenciais inválidas mostram alerta geral e não criam sessão', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=login')
    const d = within(await dialog())
    await fillLogin(user, d, { email: ANA.email, password: 'errada123' })
    expect(await d.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos')
    expect(sessionStore.getState().status).toBe('anonymous')
  })

  it('após entrar volta ao redirect e fecha o modal', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/?auth=login&redirect=%2Fcheckout')
    await fillLogin(user, within(await dialog()))
    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.search).toEqual({})
    expect(await screen.findByRole('button', { name: /Menu do usuário/ })).toBeInTheDocument()
  })

  it('descarta redirect externo (open redirect) e permanece no contexto atual', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/?auth=login&redirect=//evil.com')
    await fillLogin(user, within(await dialog()))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe('/')
  })

  it('"Esqueceu a senha?" e login social avisam "Indisponível" sem criar sessão', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=login')
    const d = within(await dialog())
    await user.click(d.getByRole('button', { name: 'Esqueceu a senha?' }))
    expect(d.getByRole('status')).toHaveTextContent('Indisponível nesta demonstração')
    await user.click(d.getByRole('button', { name: 'Continuar com Google' }))
    expect(d.getByRole('status')).toHaveTextContent('login com Google')
    expect(sessionStore.getState().status).toBe('anonymous')
  })
})

describe('modal de cadastro', () => {
  async function fill(user: User, d: ReturnType<typeof within>, email: string) {
    await user.type(d.getByLabelText('Nome de usuário'), 'Carla Dias')
    await user.type(d.getByLabelText('E-mail'), email)
    await user.type(d.getByLabelText('Senha'), 'Senha@789')
    await user.type(d.getByLabelText('Confirmar senha'), 'Senha@789')
    await user.click(submitButton(d, 'Criar conta'))
  }

  it('valida senha fraca e confirmação divergente', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=register')
    const d = within(await dialog())
    await user.type(d.getByLabelText('Senha'), 'abc')
    await user.type(d.getByLabelText('Confirmar senha'), 'abd')
    await user.click(submitButton(d, 'Criar conta'))
    expect(d.getByText('A senha deve ter ao menos 8 caracteres')).toBeInTheDocument()
    expect(d.getByText('As senhas não conferem')).toBeInTheDocument()
    expect(d.getByLabelText('Confirmar senha')).toHaveAttribute('aria-invalid', 'true')
  })

  it('cria a conta e autentica', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/?auth=register')
    await fill(user, within(await dialog()), 'carla@example.com')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(sessionStore.getState().user?.email).toBe('carla@example.com')
    expect(router.state.location.pathname).toBe('/')
  })

  it('conflito de cadastro (cenário register-conflict): erro no campo e-mail com foco', async () => {
    resetRuntime('register-conflict')
    const user = userEvent.setup()
    renderApp('/?auth=register')
    const d = within(await dialog())
    await fill(user, d, 'qualquer@example.com')
    const email = d.getByLabelText('E-mail')
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    expect(document.getElementById(email.getAttribute('aria-describedby')!)).toHaveTextContent('Este e-mail já está cadastrado')
    await waitFor(() => expect(email).toHaveFocus())
    expect(sessionStore.getState().status).toBe('anonymous')
  })

  it('e-mail já cadastrado no cenário padrão também vira erro de campo', async () => {
    const user = userEvent.setup()
    renderApp('/?auth=register')
    const d = within(await dialog())
    await fill(user, d, ANA.email)
    await waitFor(() => expect(d.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true'))
  })

  it('alterna entre login e cadastro mantendo o redirect', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/?auth=login&redirect=%2Fprofile')
    const d = within(await dialog())
    await user.click(d.getByRole('button', { name: 'Criar conta' }))
    await waitFor(() => expect(router.state.location.search).toEqual({ auth: 'register', redirect: '/profile' }))
  })
})

describe('rotas privadas e sessão', () => {
  it('/checkout sem sessão leva ao login preservando o destino e, após entrar, retoma /checkout', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/checkout')
    const d = within(await dialog())
    expect(router.state.location.pathname).toBe('/')
    expect(router.state.location.search).toEqual({ auth: 'login', redirect: '/checkout' })
    await fillLogin(user, d)
    await waitFor(() => expect(router.state.location.pathname).toBe('/checkout'))
  })

  it('fechar o modal sem sessão numa rota privada volta ao início', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/profile')
    await dialog()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.state.location.pathname).toBe('/')
    expect(router.state.location.search).toEqual({})
  })

  it('sessão expirada no checkout: aviso acessível e login com redirect para o contexto atual', async () => {
    await loginAs(ANA)
    const { router } = renderApp('/checkout')
    await screen.findByRole('heading', { name: 'Pagamento com carteira' })
    act(() => sessionStore.expire('SESSION_EXPIRED'))
    const d = within(await dialog())
    expect(d.getByRole('alert')).toHaveTextContent('Sua sessão expirou')
    expect(router.state.location.pathname).toBe('/checkout')
    expect(router.state.location.search).toEqual({ auth: 'login', redirect: '/checkout' })
    // a página continua montada por baixo do modal
    expect(screen.getByRole('heading', { name: 'Pagamento com carteira', hidden: true })).toBeInTheDocument()
  })

  it('com sessão restaurada, o logout pelo menu volta ao início e mostra "Entrar"', async () => {
    const user = userEvent.setup()
    await loginAs(ANA)
    const { router } = renderApp('/profile')
    await user.click(await screen.findByRole('button', { name: /Menu do usuário/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Sair' }))
    await waitFor(() => expect(sessionStore.getState().status).toBe('anonymous'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })
})

describe('contador do carrinho no Header', () => {
  it('visitante: usa o carrinho local', async () => {
    guestCart.add({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 })
    renderApp('/')
    expect(await screen.findByRole('link', { name: 'Carrinho, 2 itens' })).toBeInTheDocument()
  })

  it('autenticado: usa getCart via Query (merge no login)', async () => {
    const user = userEvent.setup()
    guestCart.add({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 })
    renderApp('/?auth=login')
    await fillLogin(user, within(await dialog()))
    await waitFor(() => expect(guestCart.getItems()).toEqual([]))
    expect(await screen.findByRole('link', { name: /Carrinho, \d+ itens?/ })).toBeInTheDocument()
  })
})
