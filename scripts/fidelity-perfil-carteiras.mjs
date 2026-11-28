// Screenshots de Perfil e Carteiras (1440, 414, 390) + medidas do DOM + comparação com o Figma (2x -> 1x).
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-perfil-carteiras.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
await mkdir(out, { recursive: true })

const rect = (el) => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
}

async function open(page, route, ready) {
  await page.goto(`${base}/?reset=1`)
  await page.goto(`${base}/?auth=login&redirect=${encodeURIComponent(route)}`)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill('ana@example.com')
  await dialog.locator('#login-password').fill('Senha@123')
  await dialog.getByRole('button', { name: 'Entrar' }).last().click()
  await ready.call(page).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
}

const browser = await chromium.launch()
const metrics = {}
for (const [name, width, height] of [['1440', 1440, 900], ['414', 414, 896], ['390', 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  // Perfil: o Figma mostra campos vazios; aqui os dados do usuário seed (Ana) preenchem.
  await open(page, '/profile', function () { return this.getByLabel(/Nome de exibição/) })
  await page.screenshot({ path: path.join(out, `perfil-${name}.png`), fullPage: true })
  metrics[`perfil-${name}`] = await page.evaluate((src) => {
    const r = eval(`(${src})`)
    return {
      h1: r(document.querySelector('h1')),
      nav: r(document.querySelector('nav[aria-label="Menu da conta"]')),
      inputs: [...document.querySelectorAll('main input:not([type=file])')].slice(0, 4).map(r),
      salvar: r([...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Salvar')),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageH: document.documentElement.scrollHeight,
    }
  }, rect.toString())

  await page.goto(`${base}/wallets`)
  await page.getByRole('form', { name: 'Carteira principal' }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(out, `carteiras-${name}.png`), fullPage: true })
  metrics[`carteiras-${name}`] = await page.evaluate((src) => {
    const r = eval(`(${src})`)
    return {
      nav: r(document.querySelector('nav[aria-label="Menu da conta"]')),
      inputs: [...document.querySelectorAll('main input')].slice(0, 6).map(r),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageH: document.documentElement.scrollHeight,
    }
  }, rect.toString())
  await ctx.close()
}
await browser.close()
console.log(JSON.stringify(metrics, null, 1))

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
await sideBySide('cmp-perfil-1440.png', await cropFig('desktop-perfil.png', 0, 0, 1440, 880), await cropImpl('perfil-1440.png', 0, 0, 1440, 880))
await sideBySide('cmp-carteiras-1440.png', await cropFig('desktop-carteiras.png', 0, 0, 1440, 780), await cropImpl('carteiras-1440.png', 0, 0, 1440, 780))
