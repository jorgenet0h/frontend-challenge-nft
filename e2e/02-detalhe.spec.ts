// Item 2: acesso direto ao detalhe e tratamento de recurso inexistente.
import { test, expect, boot, bootCatalog, nftCard, isMobile } from './fixtures'

test.describe('detalhe do NFT', () => {
  test('acesso direto mostra nome, preço, edições, coleção e atributos', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await expect(page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' })).toBeVisible()
    await expect(page.getByText('1.19 ETH').locator('visible=true').first()).toBeVisible()
    await expect(page.getByText('Kurio Apes', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Óculos, Esmeralda, Raro')).toBeVisible()
    await expect(page.getByRole('radiogroup', { name: 'Edição' }).getByRole('radio')).toHaveCount(3)
    await expect(page).toHaveTitle(/Emerald Ape #042/)
  })

  test('recarregar o detalhe (refresh) mantém a página', async ({ page }) => {
    await boot(page, { path: '/nft/nft-003' })
    await expect(page.getByRole('heading', { level: 1, name: 'Neon Vessel #552' })).toBeVisible()
    await expect(page.getByText('1.99 ETH').locator('visible=true').first()).toBeVisible()
    // O preço antigo (2.29) só aparece na coluna de preço do desktop.
    if (!isMobile(page)) await expect(page.getByText('2.29 ETH').first()).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Neon Vessel #552' })).toBeVisible()
  })

  test('NFT inexistente mostra 404 com caminho de volta ao catálogo', async ({ page }) => {
    await boot(page, { path: '/nft/nft-inexistente' })
    await expect(page.getByRole('heading', { level: 1, name: 'NFT não encontrado' })).toBeVisible()
    await expect(page.getByText('Erro 404')).toBeVisible()
    await page.getByRole('link', { name: 'Voltar ao catálogo' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('list', { name: 'NFTs do catálogo' })).toBeVisible()
  })

  test('do card ao detalhe e de volta pelo histórico', async ({ page }) => {
    await bootCatalog(page)
    await nftCard(page, 'Sage Nomad #009').getByRole('link').click()
    await expect(page).toHaveURL(/\/nft\/nft-002$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Sage Nomad #009' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('list', { name: 'NFTs do catálogo' })).toBeVisible()
  })

  test('NFT totalmente esgotado desabilita a compra e explica o motivo', async ({ page }) => {
    await boot(page, { path: '/nft/nft-021' })
    await expect(page.getByText('Todas as edições deste NFT estão esgotadas.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Adicionar ao carrinho' })).toBeDisabled()
    await expect(page.getByRole('button', { name: /^Comprar/ })).toBeDisabled()
  })

  test('edição esgotada fica desabilitada e a quantidade respeita o limite', async ({ page }) => {
    // nft-006 (Ivory Baron): edição 1/1 disponível; 1/10 e 1/50 abertas. Troca de edição reinicia a quantidade.
    await boot(page, { path: '/nft/nft-006' })
    const quantity = page.getByRole('status').filter({ hasText: /Disponíveis:/ })
    await expect(quantity).toBeVisible()
    await page.getByRole('radio', { name: '1/1', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Aumentar quantidade' })).toBeDisabled()
    await page.getByRole('radio', { name: '1/10', exact: true }).click()
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
    await expect(page.getByLabel('Quantidade selecionada')).toHaveText('2')
  })
})
