// Item 9: alteração de preço/disponibilidade via Socket.IO durante o checkout impede confirmar valor desatualizado.
// Os eventos nascem em `__mock.changeNft` (engine -> socket do mock) e chegam ao app pelo socket.io-client.
import {
  expect,
  mock,
  openCheckout,
  receiptDialog,
  reviewDialog,
  reviewOrder,
  sendOrder,
  test,
} from './fixtures'

test.describe('tempo real durante o checkout', () => {
  test('preço muda no pagamento: resumo e aviso atualizam; o pedido sai com o novo valor', async ({ page }) => {
    await openCheckout(page)
    await expect(page.getByTestId('checkout-total')).toHaveText('1.206 ETH')

    // O primeiro evento pode preceder o handshake do socket: repete até a interface refletir (mesmo estado final).
    await expect(async () => {
      await mock(page, 'changeNft', 'nft-001', { priceEth: '1.50' })
      await expect(page.getByTestId('checkout-total')).toHaveText('1.516 ETH', { timeout: 1_500 })
    }).toPass({ timeout: 15_000 })
    await expect(page.getByRole('status', { name: 'Avisos do carrinho' })).toContainText(/Emerald Ape/)

    await reviewOrder(page)
    await expect(reviewDialog(page).getByTestId('review-total')).toHaveText('1.516 ETH')
    await sendOrder(page)
    await expect(receiptDialog(page).getByTestId('receipt-total')).toHaveText('1.516 ETH')
  })

  test('preço muda com a revisão aberta: exige "Confirmar novo valor" e não envia o valor antigo', async ({ page }) => {
    await openCheckout(page)
    await reviewOrder(page)
    const review = reviewDialog(page)
    await expect(review.getByTestId('review-total')).toHaveText('1.206 ETH')
    await expect(review.getByRole('button', { name: 'Enviar pedido' })).toBeVisible()

    await expect(async () => {
      await mock(page, 'changeNft', 'nft-001', { priceEth: '1.50' })
      await expect(review.getByRole('button', { name: 'Confirmar novo valor' })).toBeVisible({ timeout: 1_500 })
    }).toPass({ timeout: 15_000 })
    await expect(review.getByText('Os valores mudaram. Revise e confirme o novo valor.')).toBeVisible()
    await expect(review.getByText('Total anterior: 1.206 ETH.')).toBeVisible()
    await expect(review.getByTestId('review-total')).toHaveText('1.516 ETH')
    // O botão de envio simples (valor antigo) não existe mais; nada foi criado ainda.
    await expect(review.getByRole('button', { name: 'Enviar pedido' })).toHaveCount(0)
    await expect(page).toHaveURL(/\/checkout$/)

    await review.getByRole('button', { name: 'Confirmar novo valor' }).click()
    await expect(receiptDialog(page).getByTestId('receipt-total')).toHaveText('1.516 ETH')
  })

  test('edição esgota com a revisão aberta: bloqueia o envio e mantém os itens', async ({ page }) => {
    await openCheckout(page)
    await reviewOrder(page)
    const review = reviewDialog(page)

    await expect(async () => {
      await mock(page, 'changeNft', 'nft-001', { editions: { 'ed-1-10': 0 } })
      await expect(review.getByText('Alguns itens não estão mais disponíveis.')).toBeVisible({ timeout: 1_500 })
    }).toPass({ timeout: 15_000 })
    await expect(review.getByRole('button', { name: /Enviar pedido|Confirmar novo valor/ })).toBeDisabled()
    await expect(review.getByRole('link', { name: 'Voltar ao carrinho' })).toBeVisible()
    await expect(page).toHaveURL(/\/checkout$/)

    await review.getByRole('link', { name: 'Voltar ao carrinho' }).click()
    await expect(page.getByRole('listitem', { name: 'Emerald Ape #042' })).toBeVisible()
    await expect(page.getByText(/indispon|esgotad/i).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Finalizar compra' })).toBeDisabled()
  })

  test('cenário price-changed-on-checkout: o envio recebe QUOTE_CHANGED e pede a confirmação do novo valor', async ({ page }) => {
    await openCheckout(page, { scenario: 'price-changed-on-checkout' })
    await reviewOrder(page)
    const review = reviewDialog(page)
    await sendOrder(page)
    await expect(review.getByRole('button', { name: 'Confirmar novo valor' })).toBeVisible()
    await expect(review.getByText('Os valores mudaram. Revise e confirme o novo valor.')).toBeVisible()
    await expect(page).toHaveURL(/\/checkout$/)

    await review.getByRole('button', { name: 'Confirmar novo valor' }).click()
    await expect(receiptDialog(page)).toBeVisible()
  })

  test('cenário sold-out-on-checkout: o envio falha por disponibilidade e nada é cobrado', async ({ page }) => {
    await openCheckout(page, { scenario: 'sold-out-on-checkout' })
    await reviewOrder(page)
    const review = reviewDialog(page)
    await sendOrder(page)
    await expect(review.getByText('Alguns itens não estão mais disponíveis.')).toBeVisible()
    await expect(review.getByRole('button', { name: /Enviar pedido|Confirmar novo valor/ })).toBeDisabled()
    await expect(page).toHaveURL(/\/checkout$/)
  })
})
