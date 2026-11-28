// Item 12: skeletons durante carregamento lento, feedback de falha e recuperação com "Tentar novamente".
import {
  addToCartFromDetail,
  boot,
  bootCatalog,
  cartLink,
  expect,
  mock,
  test,
} from './fixtures'
import { cardList, searchFor, settled } from './catalogo-helpers'

test.describe('skeletons (cenário slow)', () => {
  test('catálogo mostra skeletons e aviso de carregamento e depois os cards', async ({ page }) => {
    await boot(page, { scenario: 'slow', latency: 1 })
    await expect(page.getByTestId('nft-skeletons')).toBeVisible()
    await expect(page.getByText('Carregando NFTs…')).toBeVisible()
    await expect(cardList(page)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('nft-skeletons')).toHaveCount(0)
  })

  test('detalhe mostra skeleton e depois o conteúdo', async ({ page }) => {
    await boot(page, { scenario: 'slow', latency: 1, path: '/nft/nft-001' })
    await expect(page.getByTestId('detalhe-skeleton')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('detalhe-skeleton')).toHaveCount(0)
  })

  test('carrinho mostra skeleton enquanto a cotação carrega', async ({ page }) => {
    await boot(page, { scenario: 'slow', path: '/nft/nft-001' })
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await addToCartFromDetail(page, { edition: '1/10' })
    await mock(page, 'setLatencyScale', 1)
    await cartLink(page).click()
    await expect(page.getByTestId('cart-skeleton')).toBeVisible()
    await expect(page.getByTestId('cart-total')).toBeVisible({ timeout: 15_000 })
  })
})

test.describe('falhas e recuperação', () => {
  test('server-error: catálogo mostra erro e "Tentar novamente" recupera quando o servidor volta', async ({ page }) => {
    await boot(page, { scenario: 'server-error' })
    const alert = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar os NFTs' })
    await expect(alert).toBeVisible({ timeout: 15_000 })
    await mock(page, 'setScenario', 'default')
    await alert.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(cardList(page).getByRole('listitem')).toHaveCount(12)
    await expect(alert).toBeHidden()
  })

  test('offline: erro de rede no catálogo e recuperação', async ({ page }) => {
    await boot(page, { scenario: 'offline' })
    const alert = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar os NFTs' })
    await expect(alert).toBeVisible({ timeout: 15_000 })
    await mock(page, 'setScenario', 'default')
    await alert.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(cardList(page)).toBeVisible()
  })

  test('detalhe com falha mostra erro e recupera', async ({ page }) => {
    await boot(page, { scenario: 'server-error', path: '/nft/nft-001' })
    const alert = page.getByRole('alert').filter({ hasText: 'Não foi possível carregar o NFT' })
    await expect(alert).toBeVisible({ timeout: 15_000 })
    await mock(page, 'setScenario', 'default')
    await alert.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
  })

  test('flaky: com tentativas manuais a página termina carregada', async ({ page }) => {
    await boot(page, { scenario: 'flaky' })
    await expect(async () => {
      const retry = page.getByRole('alert').getByRole('button', { name: 'Tentar novamente' })
      if (await retry.isVisible()) await retry.click()
      await expect(cardList(page)).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 25_000 })
  })

  test('catálogo vazio (cenário empty) mostra estado vazio sem erro', async ({ page }) => {
    await bootCatalog(page, { scenario: 'empty' })
    await expect(page.getByRole('heading', { name: 'Nenhum NFT disponível ainda' })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('out-of-order: a lista final corresponde à última busca, não à resposta mais lenta', async ({ page }) => {
    await bootCatalog(page, { scenario: 'out-of-order', latency: 1 })
    await searchFor(page, 'Nomad')
    await searchFor(page, 'Ape')
    await expect(page).toHaveURL(/q=Ape/)
    await settled(page)
    await expect.poll(async () => (await cardList(page).allInnerTexts()).join(' ')).toContain('Emerald Ape')
    await expect(cardList(page)).not.toContainText('Sage Nomad')
  })
})
