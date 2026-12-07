// Item 7: pagamento recusado, clique repetido sem pedido duplicado e timeout com recuperação do mesmo pedido.
import {
  expect,
  mock,
  openCheckout,
  receiptDialog,
  reviewDialog,
  reviewOrder,
  sendOrder,
  spaGo,
  test,
} from './fixtures'
import type { Page } from '@playwright/test'

/** Disponibilidade exibida para a edição 1/10 do Emerald Ape no detalhe (navegação SPA). */
async function availableOnDetail(page: Page): Promise<string> {
  await spaGo(page, '/nft/nft-001')
  await page.getByRole('radio', { name: '1/10', exact: true }).click()
  const hint = page.getByRole('status').filter({ hasText: /Disponíveis:/ })
  await expect(hint).toBeVisible()
  return (await hint.textContent()) ?? ''
}

test.describe('falhas de pagamento', () => {
  test('pagamento recusado: mostra o motivo, não cobra e mantém o carrinho', async ({ page }) => {
    await openCheckout(page, { scenario: 'payment-declined' })
    await reviewOrder(page)
    await sendOrder(page)

    await expect(page).toHaveURL(/\/order\/[^/]+$/)
    await expect(page.getByRole('heading', { name: 'Pagamento recusado' })).toBeVisible()
    await expect(page.getByText(/Nenhuma cobrança foi feita e seus itens continuam no carrinho/)).toBeVisible()
    await expect(receiptDialog(page)).toBeHidden()

    // O carrinho segue intacto e o estoque não foi consumido.
    await page.getByRole('link', { name: 'Voltar ao carrinho' }).click()
    await expect(page.getByRole('listitem', { name: 'Emerald Ape #042' })).toBeVisible()
    expect(await availableOnDetail(page)).toContain('Disponíveis: 10.')
  })

  test('após a recusa, "Tentar novamente" reabre o pagamento e, com a carteira aprovando, conclui', async ({ page }) => {
    await openCheckout(page, { scenario: 'payment-declined' })
    await reviewOrder(page)
    await sendOrder(page)
    await expect(page.getByRole('heading', { name: 'Pagamento recusado' })).toBeVisible()

    // A simulação passa a aprovar (mesma página: sem recarregar, o estado do mock é preservado).
    await mock(page, 'setScenario', 'default')
    await page.getByRole('link', { name: 'Tentar novamente' }).click()
    await expect(page).toHaveURL(/\/checkout$/)
    await reviewOrder(page)
    await sendOrder(page)
    await expect(receiptDialog(page)).toBeVisible()
  })

  test('clique repetido em "Enviar pedido" cria um único pedido', async ({ page }) => {
    const created: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'POST' && /\/api\/orders$/.test(request.url())) created.push(request.url())
    })
    await openCheckout(page, { quantity: 2 })
    await reviewOrder(page)
    const send = reviewDialog(page).getByRole('button', { name: 'Enviar pedido' })
    await send.dblclick()
    await send.click({ timeout: 500, force: true, noWaitAfter: true }).catch(() => undefined)
    await expect(receiptDialog(page)).toBeVisible()

    // Efeito observável: apenas 2 unidades saíram do estoque (10 -> 8), não 4.
    await receiptDialog(page).getByRole('link', { name: 'Continuar explorando' }).click()
    expect(await availableOnDetail(page)).toContain('Disponíveis: 8.')
    expect(created.length).toBeLessThanOrEqual(1)
  })

  test('timeout na resposta: "Tentar novamente" recupera o MESMO pedido, sem duplicar', async ({ page }) => {
    test.setTimeout(75_000)
    await openCheckout(page, { scenario: 'order-timeout', quantity: 2 })
    await reviewOrder(page)
    await sendOrder(page)

    // A resposta nunca chega: a requisição estoura o tempo limite (10 s) e o diálogo oferece nova tentativa.
    const review = reviewDialog(page)
    await expect(review.getByRole('alert').filter({ hasText: 'Não recebemos a resposta do servidor' })).toBeVisible({ timeout: 25_000 })
    await expect(page).toHaveURL(/\/checkout$/)

    await review.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(page).toHaveURL(/\/order\/[^/]+$/)
    await expect(receiptDialog(page)).toBeVisible()

    // Um único pedido foi criado: 2 unidades consumidas (10 -> 8).
    await receiptDialog(page).getByRole('link', { name: 'Continuar explorando' }).click()
    expect(await availableOnDetail(page)).toContain('Disponíveis: 8.')
  })
})
