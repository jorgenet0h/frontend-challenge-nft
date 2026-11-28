// Screenshots do carrinho em 1440 e 414 + medidas do DOM + comparação lado a lado com o Figma.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-carrinho.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
await mkdir(out, { recursive: true })

// Quantidades dos frames: desktop 2, 6 e 9; mobile 1, 1, 2 e 2.
const DESKTOP = [
  { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 },
  { nftId: 'nft-005', editionId: 'ed-1-50', quantity: 6 },
  { nftId: 'nft-006', editionId: 'ed-1-10', quantity: 9 },
]
const MOBILE = [
  { nftId: 'nft-001', editionId: 'ed-1-50', quantity: 1 },
  { nftId: 'nft-005', editionId: 'ed-1-1', quantity: 1 },
  { nftId: 'nft-006', editionId: 'ed-1-10', quantity: 2 },
  { nftId: 'nft-007', editionId: 'ed-1-50', quantity: 2 },
]

const browser = await chromium.launch()
for (const [name, width, height, items] of [['1440', 1440, 900, DESKTOP], ['414', 414, 896, MOBILE]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1`)
  await page.evaluate((v) => localStorage.setItem('kurio.guestcart', JSON.stringify(v)), items)
  await page.goto(`${base}/cart`)
  await page.getByRole('button', { name: 'Finalizar compra' }).waitFor()
  await page.getByRole('img', { name: 'Cosmic Bloom' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(out, `carrinho-${name}.png`), fullPage: true })
  const metrics = await page.evaluate(() => {
    const rect = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const rows = [...document.querySelectorAll('ul > li[aria-label]')]
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Finalizar compra')
    return {
      rows: rows.map(rect),
      summary: rect(document.querySelector('aside')),
      coupon: rect(document.querySelector('input[placeholder^="Digite"]')?.parentElement),
      finalizar: rect(btn),
      total: rect(document.querySelector('[data-testid=cart-total]')),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageH: document.documentElement.scrollHeight,
    }
  })
  console.log(name, JSON.stringify(metrics))
  await ctx.close()
}
await browser.close()

const fig = (f) => path.join(root, 'docs', 'figma', f)
const fid = (f) => path.join(out, f)
async function sideBySide(name, figBuf, implBuf) {
  const f = await sharp(figBuf).metadata()
  const i = await sharp(implBuf).metadata()
  const height = Math.max(f.height, i.height)
  await sharp({ create: { width: f.width + 8 + i.width, height, channels: 3, background: '#ff00ff' } })
    .composite([{ input: figBuf, left: 0, top: 0 }, { input: implBuf, left: f.width + 8, top: 0 }])
    .png()
    .toFile(fid(name))
  console.log(name)
}
const cropFig = (file, x, y, w, h) =>
  sharp(fig(file)).extract({ left: x * 2, top: y * 2, width: w * 2, height: h * 2 }).resize({ width: w }).png().toBuffer()
const cropImpl = async (file, x, y, w, h) => {
  const meta = await sharp(fid(file)).metadata()
  return sharp(fid(file)).extract({ left: x, top: y, width: w, height: Math.min(h, meta.height - y) }).png().toBuffer()
}
await sideBySide('cmp-carrinho-1440.png', await cropFig('desktop-carrinho.png', 0, 0, 1440, 620), await cropImpl('carrinho-1440.png', 0, 0, 1440, 620))
await sideBySide('cmp-carrinho-414.png', await cropFig('mobile-carrinho.png', 0, 0, 414, 896), await cropImpl('carrinho-414.png', 0, 0, 414, 896))
