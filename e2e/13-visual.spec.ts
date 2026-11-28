// Regressão visual: Início, Detalhe, Carrinho e Pagamento (desktop e mobile), com dados estáveis
// (cenário default, latência 0, animações desabilitadas, fontes e imagens carregadas).
import type { Page } from '@playwright/test'
import { addToCartFromDetail, boot, cartLink, expect, login, test } from './fixtures'
import { cardList } from './catalogo-helpers'

async function stabilize(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready
    document.querySelectorAll('img').forEach((img) => (img.loading = 'eager'))
    await Promise.all(
      [...document.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r }))),
    )
  })
  await page.addStyleTag({ content: '*,*::before,*::after{caret-color:transparent!important}li:has(button[aria-label="Fechar aviso"]){display:none!important}' })
}

test.describe('regressão visual', () => {
  test('Início', async ({ page }) => {
    await boot(page)
    await expect(cardList(page)).toBeVisible()
    await stabilize(page)
    await expect(page).toHaveScreenshot('inicio.png', { fullPage: true })
  })

  test('Detalhe', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Mais desta coleção' })).toBeVisible()
    await stabilize(page)
    await expect(page).toHaveScreenshot('detalhe.png', { fullPage: true })
  })

  test('Carrinho', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await login(page)
    await cartLink(page).click()
    await expect(page.getByTestId('cart-total')).toHaveText('2.396 ETH')
    await expect(page.getByRole('heading', { name: 'Colecionadores também viram' })).toBeVisible()
    await stabilize(page)
    await expect(page).toHaveScreenshot('carrinho.png', { fullPage: true })
  })

  test('Pagamento', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await login(page)
    await cartLink(page).click()
    await page.getByRole('button', { name: 'Finalizar compra' }).click()
    await expect(page.getByTestId('checkout-total')).toHaveText('2.396 ETH')
    await expect(page.getByRole('radio', { name: /Carteira principal/ })).toBeVisible()
    await stabilize(page)
    await expect(page).toHaveScreenshot('pagamento.png', { fullPage: true })
  })
})
