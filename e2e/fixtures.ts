// Fixtures e helpers dos E2E. Cada teste recebe um contexto novo do Playwright (localStorage vazio);
// `boot` ainda zera explicitamente localStorage e o estado dos mocks (cenário, banco, falhas, liquidação)
// e recarrega a página, porque o EventGate não zera na reconexão (decisões 68 e 72).
import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { mock, waitForMock } from './mock'

export { expect, mock }
export const test = base

/** Credenciais fictícias documentadas no README. */
export const ANA = { email: 'ana@example.com', password: 'Senha@123', displayName: 'Ana' } as const
export const BRUNO = { email: 'bruno@example.com', password: 'Senha@456', displayName: 'Bruno' } as const
export type Credentials = { email: string; password: string; displayName: string }

/** Cupons documentados. */
export const COUPONS = { percent: 'WELCOME10', fixed: 'SAVE005', expired: 'SUMMER20' } as const

export interface BootOptions {
  scenario?: string
  /** Caminho inicial (padrão `/`). */
  path?: string
  /** Escala de latência após o carregamento (padrão 0; use 1 para lentidão real). */
  latency?: number
}

/** Estado isolado: localStorage limpo, `__mock.reset(cenário)`, recarga e latência controlada. */
export async function boot(page: Page, options: BootOptions = {}): Promise<void> {
  const { scenario = 'default', path = '/', latency = 0 } = options
  await page.goto('/')
  await waitForMock(page)
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await mock(page, 'reset', scenario)
  await page.goto(path)
  await waitForMock(page)
  await mock(page, 'setLatencyScale', latency)
}

/** Abre o catálogo e espera a primeira página renderizar. */
export async function bootCatalog(page: Page, options: BootOptions = {}): Promise<void> {
  await boot(page, { ...options, path: options.path ?? '/' })
  if ((options.scenario ?? 'default') === 'default') {
    await expect(page.getByRole('list', { name: 'NFTs do catálogo' })).toBeVisible()
  }
}

export function isMobile(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1440) < 768
}

export function authDialog(page: Page): Locator {
  return page.getByRole('dialog')
}

/** Abre o modal de login pelo botão "Entrar" (cabeçalho no desktop, menu no mobile). */
export async function openLoginModal(page: Page): Promise<void> {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Entrar' }).click()
  } else {
    await page.getByRole('banner').getByRole('button', { name: 'Entrar' }).click()
  }
  await expect(authDialog(page)).toBeVisible()
}

export async function fillLogin(page: Page, who: Pick<Credentials, 'email' | 'password'>): Promise<void> {
  const dialog = authDialog(page)
  await dialog.locator('#login-email').fill(who.email)
  await dialog.locator('#login-password').fill(who.password)
  await dialog.locator('form button[type=submit]').click()
}

/** Login completo pela interface; espera o modal fechar e o usuário aparecer. */
export async function login(page: Page, who: Credentials = ANA): Promise<void> {
  await openLoginModal(page)
  await fillLogin(page, who)
  await expect(authDialog(page)).toBeHidden()
  await expectLoggedIn(page, who.displayName)
}

export async function expectLoggedIn(page: Page, displayName: string): Promise<void> {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu.getByRole('link', { name: 'Meu perfil' })).toBeVisible()
    await menu.getByRole('button', { name: 'Fechar menu' }).click()
    await expect(menu).toBeHidden()
  } else {
    await expect(page.getByRole('button', { name: `Menu do usuário ${displayName}` })).toBeVisible()
  }
}

export async function expectLoggedOut(page: Page): Promise<void> {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu.getByRole('button', { name: 'Entrar' })).toBeVisible()
    await menu.getByRole('button', { name: 'Fechar menu' }).click()
    await expect(menu).toBeHidden()
  } else {
    await expect(page.getByRole('banner').getByRole('button', { name: 'Entrar' })).toBeVisible()
  }
}

export async function logout(page: Page): Promise<void> {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Sair' }).click()
  } else {
    await openUserMenu(page, 'Sair')
  }
}

/** Navega por um item do menu da conta (Meu perfil / Carteiras) no desktop ou no mobile. */
export async function goToAccountPage(
  page: Page,
  item: 'Meu perfil' | 'Carteiras',
  timeout = 20_000,
): Promise<void> {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click({ timeout })
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: item }).click({ timeout })
  } else {
    await openUserMenu(page, item, timeout)
  }
}

/** Abre o menu do usuário e escolhe um item; repete se o cabeçalho remontar no meio do clique. */
async function openUserMenu(page: Page, item: string, timeout = 20_000): Promise<void> {
  await expect(async () => {
    await page.getByRole('button', { name: /^Menu do usuário/ }).click({ timeout: 3_000 })
    await page.getByRole('menuitem', { name: item }).click({ timeout: 3_000 })
  }).toPass({ timeout })
}

/** Navegação SPA (sem recarregar): preserva o estado de runtime dos mocks e do socket. */
export async function spaGo(page: Page, path: string): Promise<void> {
  await page.evaluate((to) => {
    window.history.pushState({}, '', to)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

export function nftCard(page: Page, name: string): Locator {
  return page.getByRole('list', { name: 'NFTs do catálogo' }).getByRole('listitem').filter({ hasText: name })
}

/** Adiciona ao carrinho a partir do detalhe (`/nft/<id>`), com edição e quantidade opcionais. */
export async function addToCartFromDetail(page: Page, options: { edition?: string; quantity?: number } = {}): Promise<void> {
  if (options.edition) await page.getByRole('radio', { name: options.edition, exact: true }).click()
  for (let i = 1; i < (options.quantity ?? 1); i++) await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByText('Adicionado ao carrinho').first()).toBeVisible()
}

/** Botão de favorito visível do NFT ("Favorito" no detalhe desktop; ícone com rótulo nos demais). */
export function favoriteToggle(page: Page, nftName: string): Locator {
  return page.getByRole('button', { name: new RegExp(`^(Favorito|Favoritar ${nftName})$`) }).locator('visible=true').first()
}

export function cartLink(page: Page): Locator {
  return page.getByRole('link', { name: /^Carrinho/ })
}

/** Conecta a carteira simulada no checkout (provedor padrão) e espera o estado conectado. */
export async function connectWallet(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await page.getByRole('button', { name: 'Aprovar' }).click()
  await expect(page.getByText(/Conectado:/)).toBeVisible()
}

export interface CheckoutOptions {
  /** Detalhe de onde o item é adicionado (padrão: Emerald Ape, `nft-001`). */
  nftPath?: string
  edition?: string
  quantity?: number
  scenario?: string
  who?: Credentials
}

/** Leva o usuário ao pagamento: adiciona o item como visitante, entra (merge) e abre `/checkout`. */
export async function openCheckout(page: Page, options: CheckoutOptions = {}): Promise<void> {
  const { nftPath = '/nft/nft-001', edition = '1/10', quantity = 1, scenario, who = ANA } = options
  await boot(page, { path: nftPath, scenario })
  await addToCartFromDetail(page, { edition, quantity })
  await login(page, who)
  await cartLink(page).click()
  await expect(page).toHaveURL(/\/cart$/)
  await page.getByRole('button', { name: 'Finalizar compra' }).click()
  await expect(page).toHaveURL(/\/checkout$/)
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeVisible()
  await expect(page.getByRole('radio', { name: /Carteira principal/ })).toBeVisible()
  await expect(page.getByTestId('checkout-total')).toBeVisible()
}

export function reviewDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Revisar pedido' })
}

/** Conecta a carteira, abre a revisão e (opcionalmente) envia o pedido. */
export async function reviewOrder(page: Page): Promise<void> {
  await connectWallet(page)
  await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeEnabled()
  await page.getByRole('button', { name: 'Confirmar compra' }).click()
  await expect(reviewDialog(page)).toBeVisible()
}

export async function sendOrder(page: Page): Promise<void> {
  await reviewDialog(page).getByRole('button', { name: 'Enviar pedido' }).click()
}

export function receiptDialog(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Seus NFTs agora estão na sua carteira' })
}

/** Espera o socket.io-client do app (autenticado) conectar ao Socket.IO simulado. */
export async function waitForSocket(page: Page): Promise<void> {
  await expect.poll(() => mock(page, 'emitRaw', 'e2e.ping', {})).toBeGreaterThan(0)
}
