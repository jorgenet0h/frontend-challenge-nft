// Screenshots dos modais de Login/Cadastro (1440 e 414) + comparação com os frames do Figma.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-auth.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
await mkdir(out, { recursive: true })

const figma = (file) => path.join(root, 'docs', 'figma', file)
const half = (file, region) => {
  let img = sharp(figma(file))
  if (region) img = img.extract({ left: region.x * 2, top: region.y * 2, width: region.w * 2, height: region.h * 2 })
  return img.resize({ width: region ? region.w : 414 }).png().toBuffer()
}

async function stack(name, top, bottom) {
  const t = await sharp(top).metadata()
  const b = await sharp(bottom).metadata()
  // lado a lado: Figma à esquerda, implementação à direita
  await sharp({ create: { width: t.width + b.width + 8, height: Math.max(t.height, b.height), channels: 3, background: '#ff00ff' } })
    .composite([{ input: top, left: 0, top: 0 }, { input: bottom, left: t.width + 8, top: 0 }])
    .png()
    .toFile(path.join(out, name))
  console.log(name)
}

const browser = await chromium.launch()
const jobs = [
  ['login', 'desktop', 1440, 900, 'desktop-login.png', { x: 470, y: 150, w: 520, h: 640 }],
  ['register', 'desktop', 1440, 900, 'desktop-cadastro.png', { x: 470, y: 150, w: 520, h: 690 }],
  ['login', 'mobile', 414, 896, 'mobile-login.png', null],
  ['register', 'mobile', 414, 896, 'mobile-cadastro.png', null],
]
for (const [mode, kind, width, height, figmaFile, region] of jobs) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1&auth=${mode}`)
  await page.getByRole('dialog').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
  const file = path.join(out, `auth-${mode}-${width}.png`)
  await page.screenshot({ path: file })
  const shot = region
    ? await sharp(file).extract({ left: region.x, top: region.y, width: region.w, height: Math.min(region.h, height - region.y) }).png().toBuffer()
    : await sharp(file).png().toBuffer()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const box = await page.getByRole('dialog').boundingBox()
  console.log(kind, mode, 'overflow-x:', overflow, 'dialog:', JSON.stringify(box))
  await stack(`cmp-auth-${mode}-${width}.png`, await half(figmaFile, region), shot)
  await ctx.close()
}
await browser.close()
