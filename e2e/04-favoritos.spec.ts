// Item 4: favoritos, incluindo falha de mutation (rollback) e recuperação do estado.
import { ANA, authDialog, boot, bootCatalog, expect, favoriteToggle, fillLogin, login, mock, test } from './fixtures'

test.describe('favoritos', () => {
  test('visitante é levado ao login e, ao entrar, volta ao NFT', async ({ page }) => {
    await boot(page, { path: '/nft/nft-002' })
    await favoriteToggle(page, 'Sage Nomad').click()
    await expect(authDialog(page)).toBeVisible()
    await fillLogin(page, ANA)
    await expect(authDialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/nft\/nft-002$/)
    await expect(favoriteToggle(page, 'Sage Nomad')).toHaveAttribute('aria-pressed', 'false')
  })

  test('mostra os favoritos de Ana, alterna e persiste após recarregar', async ({ page }) => {
    await bootCatalog(page)
    await login(page, ANA)
    // Ana começa com Emerald Ape e Neon Vessel favoritados; Sage Nomad não.
    await expect(page.getByRole('button', { name: 'Favoritar Emerald Ape' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Favoritar Sage Nomad' })).toHaveAttribute('aria-pressed', 'false')

    await page.getByRole('button', { name: 'Favoritar Sage Nomad' }).click()
    await expect(page.getByRole('button', { name: 'Favoritar Sage Nomad' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Sage Nomad adicionado aos favoritos')).toBeAttached()

    await page.getByRole('button', { name: 'Favoritar Emerald Ape' }).click()
    await expect(page.getByRole('button', { name: 'Favoritar Emerald Ape' })).toHaveAttribute('aria-pressed', 'false')

    await page.reload()
    await expect(page.getByRole('button', { name: 'Favoritar Sage Nomad' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Favoritar Emerald Ape' })).toHaveAttribute('aria-pressed', 'false')
  })

  test('falha ao favoritar desfaz a alteração (rollback), avisa e permite tentar de novo', async ({ page }) => {
    await bootCatalog(page)
    await login(page, ANA)
    const heart = page.getByRole('button', { name: 'Favoritar Sage Nomad' })
    await expect(heart).toHaveAttribute('aria-pressed', 'false')

    await mock(page, 'failNext', 500, { match: '/favorites/nft-002', method: 'PUT' })
    await heart.click()
    await expect(page.getByText('Favoritos não atualizados', { exact: true })).toBeVisible()
    await expect(page.getByText('Não foi possível atualizar os favoritos de Sage Nomad. A alteração foi desfeita.').first()).toBeVisible()
    await expect(heart).toHaveAttribute('aria-pressed', 'false')

    // Recuperação: a próxima tentativa passa e o servidor confirma.
    await heart.click()
    await expect(heart).toHaveAttribute('aria-pressed', 'true')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Favoritar Sage Nomad' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('falha de rede ao remover favorito restaura o coração e o estado do servidor', async ({ page }) => {
    await bootCatalog(page)
    await login(page, ANA)
    const heart = page.getByRole('button', { name: 'Favoritar Emerald Ape' })
    await expect(heart).toHaveAttribute('aria-pressed', 'true')

    await mock(page, 'failNext', 'network', { match: '/favorites/nft-001', method: 'DELETE' })
    await heart.click()
    await expect(page.getByText('Favoritos não atualizados', { exact: true })).toBeVisible()
    await expect(heart).toHaveAttribute('aria-pressed', 'true')

    await page.reload()
    await expect(page.getByRole('button', { name: 'Favoritar Emerald Ape' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('favoritos no detalhe refletem o mesmo estado dos cards', async ({ page }) => {
    await boot(page, { path: '/nft/nft-001' })
    await login(page, ANA)
    await expect(favoriteToggle(page, 'Emerald Ape')).toHaveAttribute('aria-pressed', 'true')
    await favoriteToggle(page, 'Emerald Ape').click()
    await expect(favoriteToggle(page, 'Emerald Ape')).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('link', { name: 'Kurio, página inicial' }).click()
    await expect(page.getByRole('button', { name: 'Favoritar Emerald Ape' })).toHaveAttribute('aria-pressed', 'false')
  })
})
