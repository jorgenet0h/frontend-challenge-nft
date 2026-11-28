// Item 10: eventos duplicados/antigos, desconexão e retomada de pedido pendente.
// Tudo chega à interface pelo socket.io-client do app (`emitRaw`, `dropSocket`, `settleOrder`).
import type { Page } from '@playwright/test'
import {
  boot,
  expect,
  login,
  mock,
  openCheckout,
  receiptDialog,
  reviewOrder,
  sendOrder,
  spaGo,
  test,
  waitForSocket,
} from './fixtures'

const EDITIONS = [
  { editionId: 'ed-1-1', available: 1 },
  { editionId: 'ed-1-10', available: 10 },
  { editionId: 'ed-1-50', available: 40 },
]

function nftEvent(eventId: string, version: number, priceEth: string) {
  return {
    eventId,
    type: 'nft.updated',
    resource: { type: 'nft', id: 'nft-001' },
    version,
    occurredAt: new Date().toISOString(),
    data: { nftId: 'nft-001', priceEth, oldPriceEth: null, editions: EDITIONS },
  }
}

/** Registra no navegador todo preço (X.XX ETH) que chegou a ser exibido, para provar o que NUNCA foi aplicado. */
async function recordDisplayedPrices(page: Page): Promise<void> {
  await page.evaluate(() => {
    const seen = new Set<string>()
    ;(window as unknown as { __seenPrices: Set<string> }).__seenPrices = seen
    const scan = () => {
      for (const m of document.body.innerText.matchAll(/(\d+\.\d+) ETH/g)) seen.add(m[1]!)
    }
    new MutationObserver(scan).observe(document.body, { subtree: true, childList: true, characterData: true })
    scan()
  })
}

async function displayedPrices(page: Page): Promise<string[]> {
  return page.evaluate(() => [...(window as unknown as { __seenPrices: Set<string> }).__seenPrices])
}

test.describe('eventos em tempo real', () => {
  test('evento novo atualiza o detalhe; duplicado (mesmo eventId) e antigo (versão menor) são ignorados', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await login(page)
    await expect(page.getByText('1.19 ETH').locator('visible=true').first()).toBeVisible()
    await waitForSocket(page)
    // Latência alta: o valor aplicado pelo evento fica na tela antes de o REST reconciliar.
    await mock(page, 'setLatencyScale', 10)
    await recordDisplayedPrices(page)

    await mock(page, 'emitRaw', 'nft.updated', nftEvent('e2e-evt-1', 10, '3.33'))
    await expect.poll(() => displayedPrices(page)).toContain('3.33')

    // Mesmo eventId (mesmo com versão maior): duplicado, descartado.
    await mock(page, 'emitRaw', 'nft.updated', nftEvent('e2e-evt-1', 11, '7.77'))
    // Versão antiga (<= 10) com outro eventId: descartado.
    await mock(page, 'emitRaw', 'nft.updated', nftEvent('e2e-evt-old', 4, '8.88'))
    // Evento novo e válido depois deles: prova que o fluxo seguiu funcionando.
    await mock(page, 'emitRaw', 'nft.updated', nftEvent('e2e-evt-2', 12, '4.44'))
    await expect.poll(() => displayedPrices(page)).toContain('4.44')

    const seen = await displayedPrices(page)
    expect(seen).not.toContain('7.77')
    expect(seen).not.toContain('8.88')
  })

  test('evento com payload inválido é ignorado sem quebrar a página', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await login(page)
    await waitForSocket(page)
    await mock(page, 'emitRaw', 'nft.updated', { eventId: 'lixo', type: 'nft.updated' })
    await mock(page, 'emitRaw', 'nft.updated', 'texto solto')
    await mock(page, 'changeNft', 'nft-001', { priceEth: '1.31' })
    await expect(page.getByText('1.31 ETH').locator('visible=true').first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
  })

  test('desconexão: mostra "Reconectando…", reconecta e reconcilia o que mudou durante a queda', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await login(page)
    await waitForSocket(page)
    const indicator = page.getByRole('status', { name: 'Conexão em tempo real' })

    await mock(page, 'dropSocket')
    await mock(page, 'changeNft', 'nft-001', { priceEth: '1.37' })
    await expect(indicator.getByText('Reconectando…')).toBeVisible()
    await expect(indicator.getByText('Reconectando…')).toBeHidden({ timeout: 15_000 })
    // Seja pelo evento ou pela reconciliação por REST, o valor atual aparece.
    await expect(page.getByText('1.37 ETH').locator('visible=true').first()).toBeVisible()

    // Depois da reconexão os eventos voltam a chegar.
    await waitForSocket(page)
    await mock(page, 'changeNft', 'nft-001', { priceEth: '1.41' })
    await expect(page.getByText('1.41 ETH').locator('visible=true').first()).toBeVisible()
  })
})

test.describe('pedido pendente', () => {
  async function submitPending(page: Page) {
    await openCheckout(page)
    await waitForSocket(page)
    await mock(page, 'setAutoSettle', false)
    await reviewOrder(page)
    await sendOrder(page)
    await expect(page).toHaveURL(/\/order\/[^/]+$/)
    await expect(page.getByRole('heading', { name: 'Aguardando confirmação' })).toBeVisible()
    return new URL(page.url()).pathname.split('/').pop()!
  }

  test('pendente é recuperado ao voltar ao pagamento (sem nova compra) e confirma pelo evento do dono', async ({ page }) => {
    const orderId = await submitPending(page)

    // Sair e voltar ao pagamento: o pedido pendente é retomado, não duplicado.
    await spaGo(page, '/')
    await spaGo(page, '/checkout')
    await expect(page).toHaveURL(new RegExp(`/order/${orderId}$`))
    await expect(page.getByRole('heading', { name: 'Aguardando confirmação' })).toBeVisible()

    // order.updated de OUTRO usuário (mesmo id) é ignorado.
    await mock(page, 'emitRaw', 'order.updated', {
      eventId: 'e2e-order-outro',
      type: 'order.updated',
      userId: 'user_outro',
      resource: { type: 'order', id: orderId },
      version: 99,
      occurredAt: new Date().toISOString(),
      data: { orderId, status: 'confirmed', declineReason: null },
    })
    await expect(page.getByRole('heading', { name: 'Aguardando confirmação' })).toBeVisible()
    await expect(receiptDialog(page)).toBeHidden()

    // Liquidação real: o evento chega ao dono e o recibo aparece.
    await mock(page, 'settleOrder', orderId, 'confirmed')
    await expect(receiptDialog(page)).toBeVisible()
  })

  test('pendente que a simulação recusa mostra "Pagamento recusado" em tempo real', async ({ page }) => {
    const orderId = await submitPending(page)
    await mock(page, 'settleOrder', orderId, 'declined')
    await expect(page.getByRole('heading', { name: 'Pagamento recusado' })).toBeVisible()
  })

  test('recarregar a página com pedido pendente recupera o mesmo pedido até o desfecho', async ({ page }) => {
    const orderId = await submitPending(page)
    await page.reload()
    await expect(page).toHaveURL(new RegExp(`/order/${orderId}$`))
    // Após o refresh a liquidação automática volta a valer: o pedido recuperado termina confirmado.
    await expect(receiptDialog(page)).toBeVisible({ timeout: 15_000 })
  })

  test('queda do socket durante o pendente: o desfecho é recuperado por REST após reconectar', async ({ page }) => {
    const orderId = await submitPending(page)
    await mock(page, 'dropSocket')
    await mock(page, 'settleOrder', orderId, 'confirmed')
    await expect(receiptDialog(page)).toBeVisible({ timeout: 20_000 })
  })
})
