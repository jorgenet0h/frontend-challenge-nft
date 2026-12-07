import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { login } from '@/api/endpoints'
import { ApiError } from '@/api/errors'
import { signOut } from '@/auth/auth-actions'
import { sessionStore } from '@/api/session-store'
import * as engine from '@/mocks/engine'
import { queryKeys } from '@/lib/query-keys'
import { createAppRouter } from '@/router'
import { ANA, BRUNO, loginAs } from '@/test/helpers'
import { server } from '@/test/server'

function renderApp(path = '/profile', queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))
  const view = render(<App router={router} queryClient={queryClient} />)
  return { router, queryClient, ...view }
}

// PNG 1x1 válido; `applyAccept: false` deixa o teste enviar formatos que o `accept` filtraria.
const PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
const pngFile = () => new File([Uint8Array.from(atob(PNG_BASE64), (c) => c.charCodeAt(0))], 'avatar.png', { type: 'image/png' })
const setup = () => userEvent.setup({ applyAccept: false })

const describedText = (el: HTMLElement) =>
  el
    .getAttribute('aria-describedby')!
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')

const nome = () => screen.findByLabelText(/Nome de exibição/)

describe('perfil: carga e dados', () => {
  it('mostra skeleton e depois os dados do usuário', async () => {
    await loginAs(ANA)
    server.use(
      http.get('*/api/profile', async () => {
        await delay(150)
        return HttpResponse.json(engine.getProfile('user_ana'))
      }),
    )
    renderApp()
    expect(await screen.findByRole('status', { name: 'Carregando perfil' })).toBeInTheDocument()
    expect(await nome()).toHaveValue('Ana')
    expect(screen.getByLabelText(/Nome de usuário/)).toHaveValue('ana_souza')
    expect(screen.getByLabelText(/E-mail/)).toHaveValue('ana@example.com')
    expect(screen.getByLabelText('Nome ENS')).toHaveValue('ana')
    expect(screen.getByRole('heading', { name: 'Perfil do colecionador' })).toBeInTheDocument()
  })

  it('erro de carga mostra alerta e "Tentar novamente" refaz a consulta', async () => {
    await loginAs(ANA)
    server.use(http.get('*/api/profile', () => HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Falhou' } }, { status: 500 })))
    renderApp()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar o seu perfil.')
    server.resetHandlers()
    await setup().click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await nome()).toHaveValue('Ana')
  })
})

describe('perfil: validação e edição', () => {
  it('valida campos no cliente, associa erros e foca o primeiro inválido', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    const displayName = await nome()
    const username = screen.getByLabelText(/Nome de usuário/)
    const email = screen.getByLabelText(/E-mail/)
    await user.clear(displayName)
    await user.clear(username)
    await user.type(username, 'A!')
    await user.clear(email)
    await user.type(email, 'invalido')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    for (const field of [displayName, username, email]) expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(describedText(displayName)).toContain('Informe ao menos 2 caracteres')
    expect(describedText(username)).toContain('Use 3 a 20 letras minúsculas')
    expect(describedText(email)).toContain('E-mail inválido')
    expect(displayName).toHaveFocus()
  })

  it('erro de campo da API (e-mail em uso) aparece no campo e recebe foco', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    const email = await screen.findByLabelText(/E-mail/)
    await user.clear(email)
    await user.type(email, BRUNO.email)
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(email).toHaveAttribute('aria-invalid', 'true'))
    expect(describedText(email)).toContain('Este e-mail já está cadastrado')
    expect(email).toHaveFocus()
  })

  it('usuário em uso mostra o erro no campo de usuário', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    const username = await screen.findByLabelText(/Nome de usuário/)
    await user.clear(username)
    await user.type(username, 'bruno_lima')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(await screen.findByText('Nome de usuário indisponível')).toBeInTheDocument()
    expect(username).toHaveAttribute('aria-invalid', 'true')
  })

  it('salva, avisa, atualiza Header e sessão e persiste após remontar', async () => {
    const user = setup()
    await loginAs(ANA)
    const first = renderApp()
    const displayName = await nome()
    await user.clear(displayName)
    await user.type(displayName, 'Ana Maria')
    await user.clear(screen.getByLabelText('Nome ENS'))
    await user.type(screen.getByLabelText('Nome ENS'), 'anamaria')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Perfil atualizado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Menu do usuário Ana Maria' })).toBeInTheDocument()
    expect(sessionStore.getState().user?.displayName).toBe('Ana Maria')
    expect(sessionStore.getState().user?.ensName).toBe('anamaria.eth')
    expect(first.queryClient.getQueryData(queryKeys.profile('user_ana'))).toMatchObject({ displayName: 'Ana Maria' })

    first.unmount()
    renderApp()
    expect(await nome()).toHaveValue('Ana Maria')
    expect(screen.getByLabelText('Nome ENS')).toHaveValue('anamaria')
  })
})

describe('perfil: avatar', () => {
  it('rejeita formato inválido sem enviar', async () => {
    const user = setup()
    await loginAs(ANA)
    let puts = 0
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'PUT' && request.url.endsWith('/profile/avatar')) puts += 1
    })
    renderApp()
    await nome()
    await user.upload(screen.getByLabelText('Avatar'), new File(['x'], 'animado.gif', { type: 'image/gif' }))
    expect(await screen.findByText('Use uma imagem PNG, JPEG ou WebP.')).toBeInTheDocument()
    expect(puts).toBe(0)
    server.events.removeAllListeners()
  })

  it('rejeita arquivo acima de 512 KB sem enviar', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    const big = new File([new Uint8Array(512 * 1024 + 1)], 'grande.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('Avatar'), big)
    expect(await screen.findByText('A imagem deve ter no máximo 512 KB.')).toBeInTheDocument()
    expect(sessionStore.getState().user?.avatarUrl).toBeNull()
  })

  it('aceita PNG, mostra a imagem com texto alternativo, reflete no Header e permite remover', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    expect(screen.getByRole('button', { name: 'Remover' })).toBeDisabled()
    await user.upload(screen.getByLabelText('Avatar'), pngFile())
    expect(await screen.findByText('Avatar atualizado')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Avatar de Ana' })).toHaveAttribute('src', expect.stringContaining('data:image/png;base64,'))
    expect(sessionStore.getState().user?.avatarUrl).toMatch(/^data:image\/png/)

    await user.click(screen.getByRole('button', { name: 'Remover' }))
    expect(await screen.findByText('Avatar removido')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Avatar de Ana' })).not.toBeInTheDocument()
    expect(sessionStore.getState().user?.avatarUrl).toBeNull()
  })

  it('erro da API no envio é mostrado e a imagem anterior permanece', async () => {
    const user = setup()
    await loginAs(ANA)
    server.use(
      http.put('*/api/profile/avatar', () =>
        HttpResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Imagem muito grande', fields: { avatar: 'A imagem deve ter no máximo 512 KB' } } }, { status: 422 }),
      ),
    )
    renderApp()
    await nome()
    await user.upload(screen.getByLabelText('Avatar'), pngFile())
    expect(await screen.findByText('A imagem deve ter no máximo 512 KB')).toBeInTheDocument()
    expect(sessionStore.getState().user?.avatarUrl).toBeNull()
  })
})

describe('perfil: senha', () => {
  it('senha atual incorreta aparece no campo', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    await user.type(screen.getByLabelText('Senha atual'), 'Errada@123')
    await user.type(screen.getByLabelText('Nova senha'), 'Nova@12345')
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'Nova@12345')
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }))
    expect(await screen.findByText('Senha atual incorreta')).toBeInTheDocument()
    expect(screen.getByLabelText('Senha atual')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Senha atual')).toHaveFocus()
  })

  it('valida nova senha fraca e confirmação divergente', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    await user.type(screen.getByLabelText('Senha atual'), ANA.password)
    await user.type(screen.getByLabelText('Nova senha'), 'curta')
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'outra')
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }))
    expect(await screen.findByText('A senha deve ter ao menos 8 caracteres')).toBeInTheDocument()
    expect(screen.getByText('A confirmação não confere com a nova senha')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAttribute('aria-invalid', 'true')
  })

  it('mostra e oculta a senha', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    const campo = screen.getByLabelText('Nova senha')
    expect(campo).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Mostrar nova senha' }))
    expect(campo).toHaveAttribute('type', 'text')
  })

  it('troca a senha, limpa o formulário e permite entrar com a nova (a antiga deixa de valer)', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    await user.type(screen.getByLabelText('Senha atual'), ANA.password)
    await user.type(screen.getByLabelText('Nova senha'), 'Nova@12345')
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'Nova@12345')
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }))
    expect(await screen.findByText('Senha alterada')).toBeInTheDocument()
    expect(screen.getByLabelText('Senha atual')).toHaveValue('')

    const session = await login({ email: ANA.email, password: 'Nova@12345' })
    expect(session.user.id).toBe('user_ana')
    await expect(login(ANA)).rejects.toBeInstanceOf(ApiError)
  })
})

describe('perfil: menu lateral e isolamento', () => {
  it('itens fora de escopo mostram o aviso e não navegam', async () => {
    const user = setup()
    await loginAs(ANA)
    const { router } = renderApp()
    await nome()
    for (const item of ['Atividade', 'Lista de interesse', 'Ofertas', 'Arquivos baixados', 'Suporte']) {
      await user.click(within(screen.getByRole('navigation', { name: 'Menu da conta' })).getByRole('button', { name: item }))
      expect((await screen.findAllByText('Indisponível nesta demonstração')).length).toBeGreaterThan(0)
      expect(router.state.location.pathname).toBe('/profile')
    }
  })

  it('marca a seção atual e navega para Carteiras', async () => {
    const user = setup()
    await loginAs(ANA)
    const { router } = renderApp()
    await nome()
    const nav = screen.getByRole('navigation', { name: 'Menu da conta' })
    expect(within(nav).getByRole('link', { name: 'Dados do perfil' })).toHaveAttribute('aria-current', 'page')
    await user.click(within(nav).getByRole('link', { name: 'Carteiras' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/wallets'))
  })

  it('trocar de usuário mostra os dados do novo usuário (cache isolado por userId)', async () => {
    const user = setup()
    await loginAs(ANA)
    const first = renderApp()
    expect(await nome()).toHaveValue('Ana')
    await signOut()
    first.unmount()
    await loginAs(BRUNO)
    const second = renderApp('/profile', first.queryClient)
    expect(await nome()).toHaveValue('Bruno')
    expect(screen.getByLabelText(/E-mail/)).toHaveValue('bruno@example.com')
    expect(second.queryClient.getQueryData(queryKeys.profile('user_ana'))).toBeUndefined()
    void user
  })

  it('"Sair" encerra a sessão', async () => {
    const user = setup()
    await loginAs(ANA)
    renderApp()
    await nome()
    await user.click(within(screen.getByRole('navigation', { name: 'Menu da conta' })).getByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(sessionStore.getState().status).toBe('anonymous'))
  })
})
