// Item 1: busca, filtros combinados, ordenação, paginação e restauração pelo histórico.
import { test, expect, bootCatalog } from './fixtures'
import { cardNames, cardPrices, chooseSort, searchFor, settled, withFilters, cardList } from './catalogo-helpers'

test.describe('catálogo', () => {
  test.beforeEach(async ({ page }) => {
    await bootCatalog(page)
  })

  test('mostra a primeira página com 12 NFTs e paginação de 4 páginas', async ({ page }) => {
    await expect(cardList(page).getByRole('listitem')).toHaveCount(12)
    const names = await cardNames(page)
    expect(names[0]).toBe('Emerald Ape #042')
    const pagination = page.getByRole('navigation', { name: 'Paginação' })
    await expect(pagination.getByRole('button', { name: 'Página 1' })).toHaveAttribute('aria-current', 'page')
    await expect(pagination.getByRole('button', { name: /^Página \d$/ })).toHaveCount(4)
  })

  test('busca por texto vai para a URL e filtra os resultados', async ({ page }) => {
    await searchFor(page, 'Golden')
    await expect(page).toHaveURL(/[?&]q=Golden/)
    await settled(page)
    await expect.poll(() => cardNames(page)).toContain('Golden Beat #207')
    expect(await cardNames(page)).toContain('Golden Signal #160')
    expect(await cardNames(page)).not.toContain('Emerald Ape #042')
  })

  test('busca sem resultado mostra estado vazio e "Limpar filtros" restaura a lista', async ({ page }) => {
    await searchFor(page, 'inexistente-xyz')
    await expect(page.getByRole('heading', { name: 'Nenhum NFT encontrado' })).toBeVisible()
    await page.getByRole('button', { name: 'Limpar filtros' }).click()
    await expect(page).not.toHaveURL(/q=/)
    await expect(cardList(page).getByRole('listitem')).toHaveCount(12)
  })

  test('filtros combinados (coleção, preço máximo, disponibilidade) valem juntos e ficam na URL', async ({ page }) => {
    await withFilters(page, async (root) => {
      await root.getByRole('radio', { name: 'Nomads' }).click()
    })
    await expect(page).toHaveURL(/collection=Nomads/)
    await withFilters(page, async (root) => {
      await root.getByLabel('Máximo (ETH)').fill('1.50')
      await root.getByRole('button', { name: 'Aplicar' }).click()
    })
    await withFilters(page, async (root) => {
      await root.getByRole('checkbox', { name: 'Somente disponíveis' }).click()
    })
    await expect(page).toHaveURL(/collection=Nomads/)
    await expect(page).toHaveURL(/maxPrice=1\.50/)
    await expect(page).toHaveURL(/availability=available/)
    await settled(page)
    await expect.poll(() => cardNames(page)).toContain('Violet Nomad #314')
    // Sage Nomad custa 1.69 (acima do máximo): sai do resultado.
    expect(await cardNames(page)).not.toContain('Sage Nomad #009')
    const prices = await cardPrices(page)
    expect(prices.length).toBeGreaterThan(0)
    for (const price of prices) expect(price).toBeLessThanOrEqual(1.5)
  })

  test('ordenação por preço (crescente e decrescente) e por nome', async ({ page }) => {
    await chooseSort(page, 'Menor preço')
    await expect(page).toHaveURL(/sort=price-asc/)
    await settled(page)
    await expect.poll(async () => {
      const p = await cardPrices(page)
      return p.length === 12 && p.every((v, i) => i === 0 || v >= p[i - 1]!)
    }).toBe(true)

    await chooseSort(page, 'Maior preço')
    await expect(page).toHaveURL(/sort=price-desc/)
    await expect.poll(async () => {
      const p = await cardPrices(page)
      return p.length === 12 && p.every((v, i) => i === 0 || v <= p[i - 1]!)
    }).toBe(true)

    await chooseSort(page, 'Nome (A-Z)')
    await expect(page).toHaveURL(/sort=name/)
    await expect.poll(async () => {
      const names = (await cardNames(page)).map((n) => n.replace(/ #\d+$/, ''))
      return names.length === 12 && names.every((n, i) => i === 0 || n.localeCompare(names[i - 1]!) >= 0)
    }).toBe(true)
  })

  test('paginação por número e por "Próxima página"; mudar filtro volta à página 1', async ({ page }) => {
    const first = await cardNames(page)
    const pagination = page.getByRole('navigation', { name: 'Paginação' })
    await pagination.getByRole('button', { name: 'Página 2' }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect(pagination.getByRole('button', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')
    await expect.poll(async () => (await cardNames(page))[0]).not.toBe(first[0])

    await pagination.getByRole('button', { name: 'Próxima página' }).click()
    await expect(page).toHaveURL(/page=3/)

    await page.getByRole('tab', { name: 'Em alta' }).click()
    await expect(page).toHaveURL(/tab=trending/)
    await expect(page).not.toHaveURL(/page=/)
    await expect(page.getByRole('tab', { name: 'Em alta' })).toHaveAttribute('aria-selected', 'true')
  })

  test('voltar/avançar do navegador restaura busca, filtros e página', async ({ page }) => {
    const initial = await cardNames(page)
    await page.getByRole('navigation', { name: 'Paginação' }).getByRole('button', { name: 'Página 2' }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect.poll(async () => (await cardNames(page))[0]).not.toBe(initial[0])
    const page2 = await cardNames(page)

    await chooseSort(page, 'Menor preço')
    await expect(page).toHaveURL(/sort=price-asc/)
    await expect(page).not.toHaveURL(/page=2/)

    await page.goBack()
    await expect(page).toHaveURL(/page=2/)
    await expect(page).not.toHaveURL(/sort=/)
    await expect.poll(() => cardNames(page)).toEqual(page2)

    await page.goBack()
    await expect(page).not.toHaveURL(/page=/)
    await expect.poll(() => cardNames(page)).toEqual(initial)

    await page.goForward()
    await expect(page).toHaveURL(/page=2/)
    await expect.poll(() => cardNames(page)).toEqual(page2)
  })

  test('URL compartilhada com filtros abre o catálogo já filtrado (acesso direto e recarga)', async ({ page }) => {
    await page.goto('/?collection=Nomads&sort=name')
    await settled(page)
    const filtered = await cardNames(page)
    expect(filtered).toContain('Sage Nomad #009')
    await page.reload()
    await settled(page)
    expect(await cardNames(page)).toEqual(filtered)
    await withFilters(page, async (root) => {
      await expect(root.getByRole('radio', { name: 'Nomads' })).toBeChecked()
    })
  })
})
