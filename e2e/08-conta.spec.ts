// Item 8: edição de perfil, avatar, senha e carteiras, com erros de validação.
import type { Page } from '@playwright/test'
import {
  ANA,
  BRUNO,
  bootCatalog,
  expect,
  expectLoggedIn,
  fillLogin,
  goToAccountPage,
  login,
  logout,
  openLoginModal,
  test,
  type Credentials,
} from './fixtures'

// PNG 1x1 válido, gerado em memória (nenhum arquivo de teste no repositório).
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

async function openAccount(page: Page, who: Credentials, item: 'Meu perfil' | 'Carteiras') {
  await bootCatalog(page)
  await login(page, who)
  await goToAccountPage(page, item)
}

const field = (page: Page, label: string) => page.getByRole('textbox', { name: new RegExp(`^${label}`) })

test.describe('perfil', () => {
  test('mostra os dados da conta e salva alterações (cabeçalho e recarga refletem)', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    await expect(field(page, 'Nome de exibição')).toHaveValue('Ana')
    await expect(field(page, 'E-mail')).toHaveValue(ANA.email)

    await field(page, 'Nome de exibição').fill('Ana Maria')
    await page.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(page.getByText('Perfil atualizado', { exact: true })).toBeVisible()
    await expectLoggedIn(page, 'Ana Maria')

    await page.reload()
    await expect(field(page, 'Nome de exibição')).toHaveValue('Ana Maria')
  })

  test('validação: campos inválidos mostram erro associado e não enviam', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    const name = field(page, 'Nome de exibição')
    const username = field(page, 'Nome de usuário')
    const email = field(page, 'E-mail')
    await name.fill('A')
    await username.fill('ab')
    await email.fill('nao-e-email')
    await page.getByRole('button', { name: 'Salvar', exact: true }).click()

    await expect(page.getByText('Informe ao menos 2 caracteres')).toBeVisible()
    await expect(page.getByText('Use 3 a 20 letras minúsculas, números ou _')).toBeVisible()
    await expect(page.getByText('E-mail inválido')).toBeVisible()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(name).toHaveAccessibleDescription('Informe ao menos 2 caracteres')
    await expect(page.getByText('Perfil atualizado')).toHaveCount(0)
  })

  test('e-mail de outra conta é recusado pela API com erro no campo', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    await field(page, 'E-mail').fill(BRUNO.email)
    await page.getByRole('button', { name: 'Salvar', exact: true }).click()
    await expect(field(page, 'E-mail')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('Este e-mail já está cadastrado')).toBeVisible()
  })
})

test.describe('avatar', () => {
  test('envia, exibe e remove o avatar', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    await expect(page.getByRole('button', { name: 'Remover', exact: true })).toBeDisabled()
    await page.locator('input[type=file]').setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: PNG_1X1 })
    await expect(page.getByText('Avatar atualizado', { exact: true })).toBeVisible()
    await expect(page.getByRole('main').getByRole('img', { name: 'Avatar de Ana' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('main').getByRole('img', { name: 'Avatar de Ana' })).toBeVisible()
    await page.getByRole('button', { name: 'Remover', exact: true }).click()
    await expect(page.getByText('Avatar removido', { exact: true })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Sem avatar' })).toBeVisible()
  })

  test('formato inválido e arquivo grande demais são recusados antes do envio', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    const input = page.locator('input[type=file]')
    await input.setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('texto') })
    await expect(page.getByRole('alert').filter({ hasText: 'Use uma imagem PNG, JPEG ou WebP.' })).toBeVisible()
    await input.setInputFiles({ name: 'grande.png', mimeType: 'image/png', buffer: Buffer.alloc(600 * 1024) })
    await expect(page.getByRole('alert').filter({ hasText: 'A imagem deve ter no máximo 512 KB.' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Sem avatar' })).toBeVisible()
  })
})

test.describe('senha', () => {
  const current = (page: Page) => page.locator('input[autocomplete="current-password"]')
  const fresh = (page: Page) => page.locator('input[autocomplete="new-password"]')

  test('erros de validação e senha atual incorreta', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    const form = page.getByRole('form', { name: 'Alterar senha' })
    await current(page).fill('Senha@123')
    await fresh(page).first().fill('curta')
    await fresh(page).last().fill('outra')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(page.getByText('A senha deve ter ao menos 8 caracteres')).toBeVisible()
    await expect(page.getByText('A confirmação não confere com a nova senha')).toBeVisible()

    await current(page).fill('Senha@000')
    await fresh(page).first().fill('Nova@1234')
    await fresh(page).last().fill('Nova@1234')
    await form.getByRole('button', { name: 'Alterar senha' }).click()
    await expect(current(page)).toHaveAttribute('aria-invalid', 'true')
  })

  test('altera a senha: a antiga deixa de valer e a nova entra', async ({ page }) => {
    await openAccount(page, ANA, 'Meu perfil')
    await current(page).fill(ANA.password)
    await fresh(page).first().fill('Nova@1234')
    await fresh(page).last().fill('Nova@1234')
    await page.getByRole('form', { name: 'Alterar senha' }).getByRole('button', { name: 'Alterar senha' }).click()
    await expect(page.getByText('Senha alterada', { exact: false }).first()).toBeVisible()

    await logout(page)
    await openLoginModal(page)
    await fillLogin(page, ANA)
    await expect(page.getByRole('dialog').getByRole('alert').filter({ hasText: 'E-mail ou senha incorretos.' })).toBeVisible()
    await fillLogin(page, { email: ANA.email, password: 'Nova@1234' })
    await expect(page.getByRole('dialog')).toBeHidden()
    await expectLoggedIn(page, ANA.displayName)
  })
})

test.describe('carteiras', () => {
  const VALID_ADDRESS = `0x${'ab'.repeat(20)}`

  test('mostra a carteira principal existente', async ({ page }) => {
    await openAccount(page, ANA, 'Carteiras')
    const main = page.getByRole('form', { name: 'Carteira principal' })
    await expect(main.getByRole('textbox', { name: /^Apelido da carteira/ })).toHaveValue('Carteira principal')
    await expect(main.getByRole('textbox', { name: /^Endereço da carteira/ })).not.toHaveValue('')
  })

  test('cadastro com campos inválidos mostra erros; endereço válido salva e persiste', async ({ page }) => {
    await openAccount(page, BRUNO, 'Carteiras')
    const main = page.getByRole('form', { name: 'Carteira principal' })
    await main.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Informe um apelido')).toBeVisible()
    await expect(page.getByText('Endereço inválido (0x + 40 caracteres hexadecimais)')).toBeVisible()

    await main.getByRole('textbox', { name: /^Apelido da carteira/ }).fill('Minha carteira')
    await main.getByRole('textbox', { name: /^Endereço da carteira/ }).fill('0x123')
    await main.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Endereço inválido (0x + 40 caracteres hexadecimais)')).toBeVisible()

    await main.getByRole('textbox', { name: /^Endereço da carteira/ }).fill(VALID_ADDRESS)
    await main.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Carteira cadastrada', { exact: true })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('form', { name: 'Carteira principal' }).getByRole('textbox', { name: /^Endereço da carteira/ })).toHaveValue(
      VALID_ADDRESS,
    )
  })

  test('carteira secundária igual à principal é recusada (endereço já cadastrado)', async ({ page }) => {
    await openAccount(page, ANA, 'Carteiras')
    await page.getByRole('checkbox', { name: 'Igual à carteira principal' }).click()
    const second = page.getByRole('form', { name: 'Carteira secundária' })
    await second.getByRole('textbox', { name: /^Apelido da carteira/ }).fill('Secundária')
    await second.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Esta carteira já está cadastrada')).toBeVisible()
  })

  test('adiciona uma carteira secundária com endereço próprio', async ({ page }) => {
    await openAccount(page, ANA, 'Carteiras')
    await page.getByRole('button', { name: 'Adicionar carteira secundária' }).click()
    const second = page.getByRole('form', { name: 'Carteira secundária' })
    await second.getByRole('textbox', { name: /^Apelido da carteira/ }).fill('Reserva')
    await second.getByRole('textbox', { name: /^Endereço da carteira/ }).fill(VALID_ADDRESS)
    await second.getByRole('button', { name: 'Salvar carteira' }).click()
    await expect(page.getByText('Carteira cadastrada', { exact: true })).toBeVisible()
  })
})
