// Screenshots do design system (header, footer, styleguide) em 1440 e 414 para docs/fidelidade/.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-shots.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
await mkdir(out, { recursive: true })

const browser = await chromium.launch()
for (const [name, width, height] of [['1440', 1440, 900], ['414', 414, 896]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1`)
  await page.getByRole('banner').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(out, `header-${name}.png`), clip: { x: 0, y: 0, width, height: 100 } })
  await page.locator('footer').screenshot({ path: path.join(out, `footer-${name}.png`) })
  if (width < 768) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('dialog').waitFor()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(out, `menu-${name}.png`) })
  }
  await page.goto(`${base}/styleguide`)
  await page.getByRole('heading', { name: 'Styleguide' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(out, `styleguide-${name}.png`), fullPage: true })
  // overflow horizontal?
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  console.log(name, 'overflow-x:', overflow)
  await ctx.close()
}
await browser.close()
