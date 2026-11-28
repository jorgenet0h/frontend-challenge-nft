// Helpers do catálogo (Início): lista de cards, busca, filtros e ordenação nos dois layouts
// (desktop com barra lateral; mobile com Sheet "Filtros").
import { expect, type Locator, type Page } from '@playwright/test'
import { isMobile } from './fixtures'

export function cardList(page: Page): Locator {
  return page.getByRole('list', { name: 'NFTs do catálogo' })
}

/** Nomes (com número) exibidos nos cards da página atual, na ordem da tela. */
export async function cardNames(page: Page): Promise<string[]> {
  return cardList(page).locator(':scope > li > a > p:first-of-type').allTextContents()
}

/** Preços (ETH) exibidos nos cards da página atual. */
export async function cardPrices(page: Page): Promise<number[]> {
  const texts = await cardList(page).locator(':scope > li > a > p:nth-of-type(2) > span:first-child').allTextContents()
  return texts.map((t) => Number.parseFloat(t))
}

/** Espera o fim de carregamento/atualização (a região de status do catálogo esvazia). */
export async function settled(page: Page): Promise<void> {
  await expect(page.getByRole('region', { name: 'Catálogo' }).locator('[aria-busy="true"]')).toHaveCount(0)
  await expect(cardList(page)).toBeVisible()
}

/** Busca pelo cabeçalho: no desktop abre o campo pelo ícone; no mobile o campo já está visível. */
export async function searchFor(page: Page, text: string): Promise<void> {
  if (!isMobile(page)) await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  const box = page.getByRole('searchbox', { name: 'Buscar NFTs' })
  await box.fill(text)
  await box.press('Enter')
}

/** Executa `fn` com o painel de filtros disponível (abre e fecha o Sheet no mobile). */
export async function withFilters<T>(page: Page, fn: (root: Locator) => Promise<T>): Promise<T> {
  if (!isMobile(page)) return fn(page.getByRole('complementary', { name: 'Filtros' }))
  await page.getByRole('button', { name: 'Filtros', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Filtros' })
  await expect(sheet).toBeVisible()
  const result = await fn(sheet)
  await sheet.getByRole('button', { name: 'Fechar filtros' }).click()
  await expect(sheet).toBeHidden()
  return result
}

export async function chooseSort(page: Page, label: string): Promise<void> {
  const pick = async (scope: Page | Locator) => {
    await scope.getByRole('combobox', { name: 'Ordenar por' }).click()
    await page.getByRole('option', { name: label }).click()
  }
  if (!isMobile(page)) return pick(page)
  await withFilters(page, async (sheet) => {
    await pick(sheet)
  })
}
