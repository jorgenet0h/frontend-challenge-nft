// Screenshots da Home (catálogo) em 1440 e 414 + medidas do DOM; monta comparação com o Figma.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-catalogo.mjs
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
  await page.goto(`${base}/?reset=1`)
  await page.getByRole('list', { name: 'NFTs do catálogo' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(out, `catalogo-${name}.png`), fullPage: true })
  const metrics = await page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel)
      if (!el) return null
      const r = el.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
    }
    const cards = [...document.querySelectorAll('ul[aria-label="NFTs do catálogo"] > li')].slice(0, 4).map((li) => {
      const r = li.getBoundingClientRect()
      return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
    })
    return {
      aside: box('aside'),
      tabs: box('[role=tablist]'),
      pagination: box('nav[aria-label="Paginação"]'),
      cards,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
  console.log(name, JSON.stringify(metrics))
  await ctx.close()
}
await browser.close()

// Comparação lado a lado (Figma à esquerda, implementação à direita) da região do catálogo.
const fig = (f) => path.join(root, 'docs', 'figma', f)
const fid = (f) => path.join(out, f)
async function sideBySide(name, figBuf, implPath) {
  const f = await sharp(figBuf).metadata()
  const i = await sharp(implPath).metadata()
  const height = Math.max(f.height, i.height)
  await sharp({ create: { width: f.width + 8 + i.width, height, channels: 3, background: '#ff00ff' } })
    .composite([{ input: figBuf, left: 0, top: 0 }, { input: implPath, left: f.width + 8, top: 0 }])
    .png()
    .toFile(fid(name))
  console.log(name)
}
const crop = (file, x, y, w, h, scale = 2) =>
  sharp(fig(file)).extract({ left: x * scale, top: y * scale, width: w * scale, height: h * scale }).resize({ width: w }).png().toBuffer()
// Figma desktop: header (0-100) + filtros/abas/grade (y 640-2040). Implementação: topo da página até 1500.
const implTop = await sharp(fid('catalogo-1440.png')).extract({ left: 0, top: 0, width: 1440, height: 1500 }).png().toBuffer()
await sideBySide('cmp-catalogo-1440.png', await crop('desktop-inicio.png', 0, 640, 1440, 1400), fid('catalogo-1440.png').replace('.png', '.png'))
void implTop
