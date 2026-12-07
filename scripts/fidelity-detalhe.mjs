// Screenshots do detalhe do NFT em 1440, 768, 414 e 390 + medidas do DOM + comparação lado a lado com o Figma.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-detalhe.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
await mkdir(out, { recursive: true })

const browser = await chromium.launch()
for (const [name, width, height] of [['1440', 1440, 900], ['768', 768, 1024], ['414', 414, 896], ['390', 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto(`${base}/nft/nft-001?reset=1`)
  await page.getByRole('heading', { level: 1, name: 'Emerald Ape #042' }).waitFor()
  await page.getByRole('img', { name: 'Emerald Ape #042' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(out, `detalhe-${name}.png`), fullPage: true })
  const metrics = await page.evaluate(() => {
    const rect = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const q = (s) => document.querySelector(s)
    const byText = (t) => [...document.querySelectorAll('button,span,p,h1,h2')].find((e) => e.textContent.trim() === t)
    return {
      thumbs: rect(q('ul[aria-label="Miniaturas"] li')),
      thumbsList: rect(q('ul[aria-label="Miniaturas"]')),
      mainBox: rect(q('img[alt="Emerald Ape #042"]')?.parentElement),
      mainImg: rect(q('img[alt="Emerald Ape #042"]')),
      h1: rect(q('h1')),
      comprar: rect([...document.querySelectorAll('button')].find((b) => /^comprar/i.test(b.textContent.trim()))),
      qtd: rect(q('[role=group][aria-label=Quantidade]')),
      edicao: rect(q('[role=radiogroup]')),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageH: document.documentElement.scrollHeight,
      _: byText ? 1 : 0,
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
const cropImpl = (file, x, y, w, h) =>
  sharp(fid(file)).extract({ left: x, top: y, width: w, height: Math.min(h, (0)) || h }).png().toBuffer()
// Desktop: primeira dobra (0-640). Mobile: primeira tela (0-896).
await sideBySide('cmp-detalhe-1440.png', await cropFig('desktop-detalhes.png', 0, 0, 1440, 640), await cropImpl('detalhe-1440.png', 0, 0, 1440, 640))
await sideBySide('cmp-detalhe-414.png', await cropFig('mobile-detalhes.png', 0, 0, 414, 896), await cropImpl('detalhe-414.png', 0, 0, 414, 896))
