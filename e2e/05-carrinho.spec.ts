// Item 5: carrinho, quantidades, remoção, cupom e persistência após refresh/login.
import {
  ANA,
  COUPONS,
  addToCartFromDetail,
  boot,
  cartLink,
  expect,
  login,
  test,
  authDialog,
  fillLogin,
  openLoginModal,
} from './fixtures'
import type { Page } from '@playwright/test'

const row = (page: Page, name: string) => page.getByRole('listitem', { name })
const total = (page: Page) => page.getByTestId('cart-total')
const summary = (page: Page) => page.getByRole('complementary', { name: 'Resumo do pedido' })

async function goToCart(page: Page) {
  await cartLink(page).click()
  await expect(page).toHaveURL(/\/cart$/)
}

test.describe('carrinho', () => {
  test('carrinho vazio oferece caminho para explorar', async ({ page }) => {
    await boot(page, { path: '/cart' })
    await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible()
    await page.getByRole('link', { name: 'Explorar NFTs' }).click()
    await expect(page).toHaveURL(/\/$/)
  })

  test('adicionar a partir do detalhe atualiza o contador e o resumo vem da cotação', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 2 itens')
    await goToCart(page)
    await expect(row(page, 'Emerald Ape #042')).toBeVisible()
    await expect(row(page, 'Emerald Ape #042').getByText('Edição: 1/10')).toBeVisible()
    await expect(summary(page).getByText('2.38 ETH', { exact: true })).toBeVisible()
    await expect(total(page)).toHaveText('2.396 ETH')
  })

  test('quantidades: aumentar, diminuir e limite da edição', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/10' })
    await goToCart(page)
    const line = row(page, 'Emerald Ape #042')
    const quantity = line.getByLabel('Quantidade', { exact: true })
    await line.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' }).click()
    await line.getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' }).click()
    await expect(quantity).toHaveText('3')
    await expect(summary(page).getByText('3.57 ETH', { exact: true })).toBeVisible()
    await line.getByRole('button', { name: 'Diminuir quantidade de Emerald Ape #042' }).click()
    await expect(quantity).toHaveText('2')
    await expect(total(page)).toHaveText('2.396 ETH')
    // Diminuir no mínimo (1) fica desabilitado.
    await line.getByRole('button', { name: 'Diminuir quantidade de Emerald Ape #042' }).click()
    await expect(quantity).toHaveText('1')
    await expect(line.getByRole('button', { name: 'Diminuir quantidade de Emerald Ape #042' })).toBeDisabled()
  })

  test('edição com uma única unidade não permite aumentar além do estoque', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/1' })
    await goToCart(page)
    await expect(
      row(page, 'Emerald Ape #042').getByRole('button', { name: 'Aumentar quantidade de Emerald Ape #042' }),
    ).toBeDisabled()
  })

  test('remover o item leva ao estado vazio', async ({ page }) => {
    await boot(page, { path: '/nft/nft-002' })
    await addToCartFromDetail(page, { edition: '1/10' })
    await goToCart(page)
    await page.getByRole('button', { name: 'Remover Sage Nomad #009 do carrinho' }).click()
    await expect(page.getByRole('heading', { name: 'Seu carrinho está vazio' })).toBeVisible()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho vazio')
  })

  test('cupom percentual e fixo: aplica, mostra o desconto e remove', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await goToCart(page)
    const code = page.getByRole('textbox', { name: 'Código promocional' })

    await code.fill(COUPONS.percent)
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText(`Cupom ${COUPONS.percent} aplicado`)).toBeVisible()
    await expect(summary(page).getByText(`Desconto (${COUPONS.percent})`)).toBeVisible()
    // 10% de 2.38 = 0.238: total = 2.38 - 0.238 + 0.016
    await expect(total(page)).toHaveText('2.158 ETH')

    await page.getByRole('button', { name: 'Remover cupom' }).click()
    await expect(total(page)).toHaveText('2.396 ETH')

    await code.fill(COUPONS.fixed)
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText(`Cupom ${COUPONS.fixed} aplicado`)).toBeVisible()
    // 0.05 ETH de desconto: 2.38 - 0.05 + 0.016
    await expect(total(page)).toHaveText('2.346 ETH')
  })

  test('cupom inválido e cupom expirado mostram erro no campo e não alteram o total', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/10' })
    await goToCart(page)
    const code = page.getByRole('textbox', { name: 'Código promocional' })
    const before = await total(page).textContent()

    await code.fill('NAOEXISTE')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Cupom inválido' })).toBeVisible()
    await expect(code).toHaveAttribute('aria-invalid', 'true')

    await code.fill(COUPONS.expired)
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Cupom expirado' })).toBeVisible()
    await expect(total(page)).toHaveText(before ?? '')
  })

  test('visitante: o carrinho persiste após recarregar a página', async ({ page }) => {
    await boot(page, { path: '/nft/nft-002' })
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await page.reload()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho, 2 itens')
    await goToCart(page)
    await expect(row(page, 'Sage Nomad #009').getByLabel('Quantidade', { exact: true })).toHaveText('2')
  })

  test('o carrinho do visitante é mesclado ao entrar e persiste no servidor após recarregar', async ({ page }) => {
    await boot(page, { path: '/nft/nft-002' })
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await goToCart(page)
    await page.getByRole('textbox', { name: 'Código promocional' }).fill(COUPONS.percent)
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText(`Cupom ${COUPONS.percent} aplicado`)).toBeVisible()

    await login(page, ANA)
    await expect(row(page, 'Sage Nomad #009').getByLabel('Quantidade', { exact: true })).toHaveText('2')
    await expect(page.getByText(`Cupom ${COUPONS.percent} aplicado`)).toBeVisible()

    await page.reload()
    await expect(row(page, 'Sage Nomad #009').getByLabel('Quantidade', { exact: true })).toHaveText('2')
    await expect(page.getByText(`Cupom ${COUPONS.percent} aplicado`)).toBeVisible()
  })

  test('"Finalizar compra" como visitante pede login e depois abre o pagamento', async ({ page }) => {
    await boot(page, { path: '/nft/nft-002' })
    await addToCartFromDetail(page, { edition: '1/10' })
    await goToCart(page)
    await page.getByRole('button', { name: 'Finalizar compra' }).click()
    await expect(authDialog(page)).toBeVisible()
    await fillLogin(page, ANA)
    await expect(authDialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/checkout$/)
    await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeVisible()
  })

  test('abrir o login pelo cabeçalho no carrinho não perde os itens', async ({ page }) => {
    await boot(page, { path: '/nft/nft-002' })
    await addToCartFromDetail(page, { edition: '1/10' })
    await goToCart(page)
    await openLoginModal(page)
    await page.keyboard.press('Escape')
    await expect(authDialog(page)).toBeHidden()
    await expect(row(page, 'Sage Nomad #009')).toBeVisible()
  })
})
