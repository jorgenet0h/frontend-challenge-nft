// Item 6: compra completa, do catálogo ao recibo confirmado.
import {
  ANA,
  COUPONS,
  addToCartFromDetail,
  bootCatalog,
  cartLink,
  expect,
  fillLogin,
  authDialog,
  nftCard,
  openCheckout,
  receiptDialog,
  reviewDialog,
  reviewOrder,
  sendOrder,
  test,
} from './fixtures'

test.describe('compra completa', () => {
  test('do catálogo ao recibo confirmado, com cupom, login no meio do fluxo e estoque atualizado', async ({ page }) => {
    await bootCatalog(page)
    await nftCard(page, 'Emerald Ape #042').getByRole('link').click()
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await addToCartFromDetail(page, { edition: '1/10', quantity: 2 })
    await cartLink(page).click()

    await page.getByRole('textbox', { name: 'Código promocional' }).fill(COUPONS.percent)
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText(`Cupom ${COUPONS.percent} aplicado`)).toBeVisible()
    await expect(page.getByTestId('cart-total')).toHaveText('2.158 ETH')

    // Visitante: finalizar compra exige login e retoma o pagamento.
    await page.getByRole('button', { name: 'Finalizar compra' }).click()
    await expect(authDialog(page)).toBeVisible()
    await fillLogin(page, ANA)
    await expect(page).toHaveURL(/\/checkout$/)

    // O pagamento reaproveita o cupom e o total da cotação.
    await expect(page.getByTestId('checkout-total')).toHaveText('2.158 ETH')
    await expect(page.getByRole('textbox', { name: /^E-mail/ })).toHaveValue(ANA.email)
    await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeDisabled()
    await expect(page.getByText('Conecte a carteira para continuar.')).toBeVisible()

    await reviewOrder(page)
    await expect(reviewDialog(page).getByTestId('review-total')).toHaveText('2.158 ETH')
    await sendOrder(page)

    // Recibo: só aparece depois da resposta da simulação (pedido confirmado).
    await expect(page).toHaveURL(/\/order\/[^/]+$/)
    const receipt = receiptDialog(page)
    await expect(receipt).toBeVisible()
    await expect(receipt.getByRole('definition').filter({ hasText: '2.158 ETH' }).first()).toBeVisible()
    await expect(receipt.getByTestId('receipt-total')).toHaveText('2.158 ETH')
    await expect(receipt.getByText('Carteira principal')).toBeVisible()
    await expect(receipt.getByRole('link', { name: /Ver no/ })).toHaveAttribute('href', /.+/)

    // Efeitos: carrinho esvaziado e estoque da edição reduzido (10 -> 8).
    await receipt.getByRole('link', { name: 'Continuar explorando' }).click()
    await expect(cartLink(page)).toHaveAccessibleName('Carrinho vazio')
    await nftCard(page, 'Emerald Ape #042').getByRole('link').click()
    await page.getByRole('radio', { name: '1/10', exact: true }).click()
    await expect(page.getByText('Disponíveis: 8.')).toBeVisible()
  })

  test('o pedido confirmado sobrevive ao refresh e o recibo continua disponível', async ({ page }) => {
    await openCheckout(page)
    await reviewOrder(page)
    await sendOrder(page)
    await expect(receiptDialog(page)).toBeVisible()
    await page.reload()
    await expect(receiptDialog(page)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Pedido confirmado', includeHidden: true })).toBeAttached()
  })

  test('"Voltar e editar" na revisão não cria pedido e mantém os dados', async ({ page }) => {
    await openCheckout(page)
    await reviewOrder(page)
    await reviewDialog(page).getByRole('button', { name: 'Voltar e editar' }).click()
    await expect(reviewDialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/checkout$/)
    await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeEnabled()
  })
})
