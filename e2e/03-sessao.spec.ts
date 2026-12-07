// Item 3: cadastro, login, expiração de sessão, logout e troca de usuário (dados privados não vazam).
import type { Page } from '@playwright/test'
import {
  ANA,
  BRUNO,
  addToCartFromDetail,
  favoriteToggle,
  authDialog,
  boot,
  bootCatalog,
  cartLink,
  expect,
  expectLoggedIn,
  expectLoggedOut,
  fillLogin,
  goToAccountPage,
  isMobile,
  login,
  logout,
  mock,
  openLoginModal,
  test,
} from './fixtures'

async function switchToRegister(page: Page) {
  const dialog = authDialog(page)
  if (isMobile(page)) await dialog.getByRole('button', { name: 'Crie uma conta' }).click()
  else await dialog.getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(dialog.locator('#register-email')).toBeVisible()
}

test.describe('sessão', () => {
  test('cadastro cria a conta e já entra autenticado', async ({ page }) => {
    await bootCatalog(page)
    await openLoginModal(page)
    await switchToRegister(page)
    const dialog = authDialog(page)
    await dialog.locator('#register-name').fill('Colecionador Novo')
    await dialog.locator('#register-email').fill('novo.colecionador@example.com')
    await dialog.locator('#register-password').fill('Senha@789')
    await dialog.locator('#register-confirm').fill('Senha@789')
    await dialog.locator('form button[type=submit]').click()
    await expect(dialog).toBeHidden()
    await expectLoggedIn(page, 'Colecionador')
  })

  test('cadastro com e-mail já usado mostra o erro no campo e não autentica', async ({ page }) => {
    await bootCatalog(page)
    await openLoginModal(page)
    await switchToRegister(page)
    const dialog = authDialog(page)
    await dialog.locator('#register-name').fill('Outra Ana')
    await dialog.locator('#register-email').fill(ANA.email)
    await dialog.locator('#register-password').fill('Senha@789')
    await dialog.locator('#register-confirm').fill('Senha@789')
    await dialog.locator('form button[type=submit]').click()
    await expect(dialog.locator('#register-email')).toHaveAttribute('aria-invalid', 'true')
    await expect(dialog.getByText('Este e-mail já está cadastrado')).toBeVisible()
    await expect(dialog).toBeVisible()
  })

  test('cenário register-conflict: todo cadastro conflita', async ({ page }) => {
    await bootCatalog(page, { scenario: 'register-conflict' })
    await openLoginModal(page)
    await switchToRegister(page)
    const dialog = authDialog(page)
    await dialog.locator('#register-name').fill('Pessoa Qualquer')
    await dialog.locator('#register-email').fill('qualquer@example.com')
    await dialog.locator('#register-password').fill('Senha@789')
    await dialog.locator('#register-confirm').fill('Senha@789')
    await dialog.locator('form button[type=submit]').click()
    await expect(dialog.locator('#register-email')).toHaveAttribute('aria-invalid', 'true')
    await expect(dialog).toBeVisible()
  })

  test('login com senha errada mostra erro; com a senha certa entra', async ({ page }) => {
    await bootCatalog(page)
    await openLoginModal(page)
    await fillLogin(page, { email: ANA.email, password: 'Senha@000' })
    await expect(authDialog(page).getByRole('alert').filter({ hasText: 'E-mail ou senha incorretos.' })).toBeVisible()
    await fillLogin(page, ANA)
    await expect(authDialog(page)).toBeHidden()
    await expectLoggedIn(page, ANA.displayName)
  })

  test('logout encerra a sessão e a sessão sobrevive ao refresh antes de sair', async ({ page }) => {
    await bootCatalog(page)
    await login(page, ANA)
    await page.reload()
    await expectLoggedIn(page, ANA.displayName)
    await logout(page)
    await expectLoggedOut(page)
    await page.reload()
    await expectLoggedOut(page)
  })

  test('rota privada sem sessão abre o login e, após entrar, volta à rota', async ({ page }) => {
    await boot(page, { path: '/profile' })
    await expect(authDialog(page)).toBeVisible()
    await fillLogin(page, ANA)
    await expect(authDialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/profile$/)
    await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
  })

  test('sessão expirada abre o login com aviso e, ao reentrar, retoma a mesma página', async ({ page }) => {
    await bootCatalog(page)
    await login(page, ANA)
    await goToAccountPage(page, 'Carteiras')
    await expect(page).toHaveURL(/\/wallets$/)
    await mock(page, 'expireSession')
    // A próxima requisição autenticada recebe SESSION_EXPIRED. Normalmente é a abertura do perfil (sem recarregar),
    // mas um refetch em segundo plano pode consumi-la antes do clique: o menu some e o login já está aberto.
    try {
      await goToAccountPage(page, 'Meu perfil', 4_000)
    } catch {
      /* a expiração já foi consumida em segundo plano; o aviso é verificado abaixo */
    }
    await expect(authDialog(page)).toBeVisible()
    await expect(authDialog(page).getByText('Sua sessão expirou. Entre novamente para continuar de onde parou.')).toBeVisible()
    await fillLogin(page, ANA)
    await expect(authDialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/profile$/)
    await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
  })

  test('cenário session-expired: a primeira requisição autenticada expira e o login retoma o contexto', async ({ page }) => {
    await bootCatalog(page, { scenario: 'session-expired' })
    await openLoginModal(page)
    await fillLogin(page, ANA)
    // A primeira requisição autenticada após o login responde SESSION_EXPIRED: o modal reabre com aviso.
    await expect(authDialog(page).getByText('Sua sessão expirou. Entre novamente para continuar de onde parou.')).toBeVisible()
    await fillLogin(page, ANA)
    await expect(authDialog(page)).toBeHidden()
    await expectLoggedIn(page, ANA.displayName)
    await goToAccountPage(page, 'Meu perfil')
    await expect(page.getByRole('heading', { name: 'Perfil do colecionador' })).toBeVisible()
  })

  test('troca de usuário: carrinho, favoritos e perfil de Ana não vazam para Bruno', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await login(page, ANA)
    // Dados privados de Ana: favoritos (nft-001 já favorito), carrinho e perfil.
    await expect(favoriteToggle(page, 'Emerald Ape')).toHaveAttribute('aria-pressed', 'true')
    await addToCartFromDetail(page)
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 1 item')

    await logout(page)
    await expectLoggedOut(page)
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho vazio')
    await expect(favoriteToggle(page, 'Emerald Ape')).toHaveAttribute('aria-pressed', 'false')

    await login(page, BRUNO)
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho vazio')
    await expect(favoriteToggle(page, 'Emerald Ape')).toHaveAttribute('aria-pressed', 'false')
    await goToAccountPage(page, 'Meu perfil')
    await expect(page.getByRole('textbox', { name: /^E-mail/ })).toHaveValue(BRUNO.email)
    await expect(page.locator('body')).not.toContainText(ANA.email)
  })
})
