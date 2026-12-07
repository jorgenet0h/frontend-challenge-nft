import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryHistory } from '@tanstack/react-router'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import App from '@/App'
import { getWallets } from '@/api/endpoints'
import { sessionStore } from '@/api/session-store'
import * as engine from '@/mocks/engine'
import { queryKeys } from '@/lib/query-keys'
import { createAppRouter } from '@/router'
import { ANA, BRUNO, loginAs } from '@/test/helpers'
import { server } from '@/test/server'

function renderApp(path = '/wallets', queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))
  const view = render(<App router={router} queryClient={queryClient} />)
  return { router, queryClient, ...view }
}

const ADDRESS_A = '0x1111111111111111111111111111111111111111'
const ADDRESS_B = '0x2222222222222222222222222222222222222222'

const describedText = (el: HTMLElement) =>
  el
    .getAttribute('aria-describedby')!
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent ?? '')
    .join(' ')

const form = (name: 'Carteira principal' | 'Carteira secundária') => screen.findByRole('form', { name })

async function fill(user: ReturnType<typeof userEvent.setup>, scope: ReturnType<typeof within>, values: { label?: string; address?: string; ens?: string }) {
  if (values.label !== undefined) {
    await user.clear(scope.getByLabelText(/Apelido da carteira/))
    if (values.label) await user.type(scope.getByLabelText(/Apelido da carteira/), values.label)
  }
  if (values.address !== undefined) {
    await user.clear(scope.getByLabelText(/Endereço da carteira/))
    if (values.address) await user.type(scope.getByLabelText(/Endereço da carteira/), values.address)
  }
  if (values.ens !== undefined) {
    await user.clear(scope.getByLabelText('Nome ENS'))
    if (values.ens) await user.type(scope.getByLabelText('Nome ENS'), values.ens)
  }
}

describe('carteiras: listagem e estados', () => {
  it('mostra skeleton e depois a carteira principal de Ana preenchida; secundária vazia', async () => {
    await loginAs(ANA)
    server.use(
      http.get('*/api/wallets', async () => {
        await delay(150)
        return HttpResponse.json({ wallets: engine.listWallets('user_ana') })
      }),
    )
    renderApp()
    expect(await screen.findByRole('status', { name: 'Carregando carteiras' })).toBeInTheDocument()
    const main = within(await form('Carteira principal'))
    expect(main.getByLabelText(/Apelido da carteira/)).toHaveValue('Carteira principal')
    expect(main.getByLabelText(/Endereço da carteira/)).toHaveValue('0x71C7656EC7ab88b098defB751B7401B5f6d8976F')
    expect(main.getByLabelText('Nome ENS')).toHaveValue('ana')
    expect(main.getByLabelText(/Rede/)).toHaveValue('ethereum')
    expect(screen.getByText('Você ainda não adicionou uma carteira secundária.')).toBeInTheDocument()
    expect(screen.queryByRole('form', { name: 'Carteira secundária' })).not.toBeInTheDocument()
  })

  it('erro de carga mostra alerta e "Tentar novamente"', async () => {
    await loginAs(ANA)
    server.use(http.get('*/api/wallets', () => HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Falhou' } }, { status: 500 })))
    renderApp()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Não foi possível carregar as suas carteiras.')
    server.resetHandlers()
    await userEvent.setup().click(within(alert).getByRole('button', { name: 'Tentar novamente' }))
    expect(await form('Carteira principal')).toBeInTheDocument()
  })
})

describe('carteiras: cadastro, validação e edição', () => {
  it('Bruno (sem carteira) cadastra a principal, vê o aviso e o checkout passa a listá-la', async () => {
    const user = userEvent.setup()
    await loginAs(BRUNO)
    const { queryClient } = renderApp()
    const main = within(await form('Carteira principal'))
    await fill(user, main, { label: 'Minha carteira', address: ADDRESS_A, ens: 'bruno' })
    await user.selectOptions(main.getByLabelText(/Rede/), 'polygon')
    await user.click(main.getByRole('button', { name: 'Salvar carteira' }))

    expect(await screen.findByText('Carteira cadastrada')).toBeInTheDocument()
    const saved = (await getWallets()).wallets
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({ label: 'Minha carteira', address: ADDRESS_A, ensName: 'bruno.eth', kind: 'primary', network: 'polygon' })
    // a mesma chave do checkout foi invalidada e recarregada
    await waitFor(() => expect(queryClient.getQueryData<{ wallets: unknown[] }>(queryKeys.wallets('user_bruno'))?.wallets).toHaveLength(1))
  })

  it('valida apelido, endereço e ENS no cliente, com aria-invalid/aria-describedby e foco', async () => {
    const user = userEvent.setup()
    await loginAs(BRUNO)
    renderApp()
    const main = within(await form('Carteira principal'))
    await fill(user, main, { address: '0x123', ens: 'a.b' })
    await user.click(main.getByRole('button', { name: 'Salvar carteira' }))

    const label = main.getByLabelText(/Apelido da carteira/)
    const address = main.getByLabelText(/Endereço da carteira/)
    const ens = main.getByLabelText('Nome ENS')
    for (const f of [label, address, ens]) expect(f).toHaveAttribute('aria-invalid', 'true')
    expect(describedText(label)).toContain('Informe um apelido')
    expect(describedText(address)).toContain('Endereço inválido')
    expect(describedText(ens)).toContain('Use apenas letras, números e hífen')
    expect(label).toHaveFocus()
    expect((await getWallets()).wallets).toHaveLength(0)
  })

  it('edita a carteira de Ana e persiste após remontar', async () => {
    const user = userEvent.setup()
    await loginAs(ANA)
    const first = renderApp()
    const main = within(await form('Carteira principal'))
    await fill(user, main, { label: 'Principal renomeada', ens: '' })
    await user.click(main.getByRole('button', { name: 'Salvar carteira' }))
    expect(await screen.findByText('Carteira atualizada')).toBeInTheDocument()
    first.unmount()

    renderApp()
    const again = within(await form('Carteira principal'))
    expect(again.getByLabelText(/Apelido da carteira/)).toHaveValue('Principal renomeada')
    expect(again.getByLabelText('Nome ENS')).toHaveValue('')
    expect((await getWallets()).wallets[0]?.ensName).toBeNull()
  })

  it('cadastra a secundária e mostra conflito de endereço duplicado da API no campo', async () => {
    const user = userEvent.setup()
    await loginAs(ANA)
    renderApp()
    await form('Carteira principal')
    await user.click(screen.getByRole('button', { name: /Adicionar carteira secundária/ }))
    const second = within(await form('Carteira secundária'))
    server.use(
      http.post(
        '*/api/wallets',
        () =>
          HttpResponse.json(
            { error: { code: 'WALLET_EXISTS', message: 'Esta carteira já está cadastrada', fields: { address: 'Esta carteira já está cadastrada' } } },
            { status: 409 },
          ),
        { once: true },
      ),
    )
    await fill(user, second, { label: 'Reserva', address: ADDRESS_A })
    await user.click(second.getByRole('button', { name: 'Salvar carteira' }))
    expect(await second.findByText('Esta carteira já está cadastrada')).toBeInTheDocument()
    expect(second.getByLabelText(/Endereço da carteira/)).toHaveAttribute('aria-invalid', 'true')
    expect(second.getByLabelText(/Endereço da carteira/)).toHaveFocus()

    await fill(user, second, { address: ADDRESS_B })
    await user.click(second.getByRole('button', { name: 'Salvar carteira' }))
    expect(await screen.findByText('Carteira cadastrada')).toBeInTheDocument()
    expect((await getWallets()).wallets.map((w) => w.kind)).toEqual(['primary', 'secondary'])
  })

  it('T003: secundária com o mesmo endereço da principal é bloqueada no cliente, sem requisição', async () => {
    const user = userEvent.setup()
    await loginAs(ANA)
    let posts = 0
    server.use(
      http.post('*/api/wallets', () => {
        posts += 1
        return HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'não deveria ser chamado' } }, { status: 500 })
      }),
    )
    renderApp()
    await form('Carteira principal')
    await user.click(screen.getByRole('button', { name: /Adicionar carteira secundária/ }))
    const second = within(await form('Carteira secundária'))
    await fill(user, second, { label: 'Reserva', address: '0x71c7656ec7ab88b098defb751b7401b5f6d8976f' })
    await user.click(second.getByRole('button', { name: 'Salvar carteira' }))
    expect(await second.findByText('Este endereço já é o da carteira principal')).toBeInTheDocument()
    expect(second.getByLabelText(/Endereço da carteira/)).toHaveAttribute('aria-invalid', 'true')
    expect(posts).toBe(0)
  })

  it('"Igual à carteira principal" copia endereço, rede e ENS para o formulário', async () => {
    const user = userEvent.setup()
    await loginAs(ANA)
    renderApp()
    await form('Carteira principal')
    await user.click(screen.getByRole('checkbox', { name: 'Igual à carteira principal' }))
    const second = within(await form('Carteira secundária'))
    expect(second.getByLabelText(/Endereço da carteira/)).toHaveValue('0x71C7656EC7ab88b098defB751B7401B5f6d8976F')
    expect(second.getByLabelText('Nome ENS')).toHaveValue('ana')
    expect(second.getByLabelText(/Apelido da carteira/)).toHaveValue('')
  })

  it('erro geral da API (sem campo) aparece como alerta no formulário', async () => {
    const user = userEvent.setup()
    await loginAs(BRUNO)
    server.use(http.post('*/api/wallets', () => HttpResponse.json({ error: { code: 'SERVER_ERROR', message: 'Serviço indisponível' } }, { status: 500 })))
    renderApp()
    const main = within(await form('Carteira principal'))
    await fill(user, main, { label: 'Falha', address: ADDRESS_A })
    await user.click(main.getByRole('button', { name: 'Salvar carteira' }))
    expect(await main.findByRole('alert')).toHaveTextContent('Serviço indisponível')
  })
})

describe('carteiras: isolamento', () => {
  it('cada usuário vê apenas as próprias carteiras', async () => {
    await loginAs(ANA)
    const first = renderApp()
    expect(within(await form('Carteira principal')).getByLabelText(/Apelido da carteira/)).toHaveValue('Carteira principal')
    first.unmount()

    sessionStore.clear()
    await loginAs(BRUNO)
    renderApp('/wallets', first.queryClient)
    const main = within(await form('Carteira principal'))
    expect(main.getByLabelText(/Apelido da carteira/)).toHaveValue('')
    expect(main.getByLabelText(/Endereço da carteira/)).toHaveValue('')
  })
})
