// Screenshots da Início completa (1440 e 414, página inteira) e comparações com o Figma.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-home.mjs
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'

const browser = await chromium.launch()
for (const [name, width, height] of [['1440', 1440, 900], ['414', 414, 896]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1`)
  await page.getByRole('list', { name: 'NFTs do catálogo' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
  // imagens abaixo da dobra são lazy: rola até o fim para carregá-las antes da captura
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 60))
    }
    scrollTo(0, 0)
  })
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(out, `home-${name}.png`), fullPage: true })
  const metrics = await page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
    }
    return {
      hero: box('#hero-title'),
      heroImg: box('section[aria-labelledby=hero-title] img'),
      promos: box('section[aria-label=Promoções]'),
      promoImg: box('section[aria-label=Promoções] img'),
      blogTitle: box('#blog-title'),
      blogCard: box('section[aria-labelledby=blog-title] article'),
      footer: box('footer'),
      pageHeight: document.documentElement.scrollHeight,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  console.log(name, JSON.stringify(metrics))
  await ctx.close()
}
await browser.close()

const fig = (f) => path.join(root, 'docs', 'figma', f)
async function sideBySide(file, figBuf, implBuf) {
  const f = await sharp(figBuf).metadata()
  const i = await sharp(implBuf).metadata()
  await sharp({ create: { width: f.width + 8 + i.width, height: Math.max(f.height, i.height), channels: 3, background: '#ff00ff' } })
    .composite([{ input: figBuf, left: 0, top: 0 }, { input: implBuf, left: f.width + 8, top: 0 }])
    .png()
    .toFile(path.join(out, file))
  console.log(file)
}
const figCrop = (file, x, y, w, h) =>
  sharp(fig(file)).extract({ left: x * 2, top: y * 2, width: w * 2, height: h * 2 }).resize({ width: w }).png().toBuffer()
const implCrop = (file, x, y, w, h) => sharp(path.join(out, file)).extract({ left: x, top: y, width: w, height: h }).png().toBuffer()

// Topo (hero): Figma y 0-650 | implementação y 0-650
await sideBySide('cmp-home-hero-1440.png', await figCrop('desktop-inicio.png', 0, 0, 1440, 650), await implCrop('home-1440.png', 0, 0, 1440, 650))
// Promos + blog: Figma y 2090-2960 | implementação a partir do início das promoções (informe PROMO_Y)
const promoY = Number(process.env.PROMO_Y ?? 2090)
await sideBySide('cmp-home-promos-1440.png', await figCrop('desktop-inicio.png', 0, 2090, 1440, 870), await implCrop('home-1440.png', 0, promoY, 1440, 870))
// Mobile: primeira tela
await sideBySide('cmp-home-414.png', await figCrop('mobile-inicio.png', 0, 0, 414, 896), await implCrop('home-414.png', 0, 0, 414, 896))
