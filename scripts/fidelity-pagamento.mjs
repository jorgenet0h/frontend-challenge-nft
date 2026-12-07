// Screenshots de Pagamento (1440 e 414) e Confirmação (1440) + medidas do DOM + comparação com o Figma.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/fidelity-pagamento.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'docs', 'fidelidade')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
await mkdir(out, { recursive: true })

// Itens dos frames: desktop (2, 6, 9 unidades), mobile (1, 1, 2, 2).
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

async function openCheckout(page, items) {
  await page.goto(`${base}/?reset=1`)
  await page.evaluate((v) => localStorage.setItem('kurio.guestcart', JSON.stringify(v)), items)
  await page.goto(`${base}/?auth=login&redirect=%2Fcheckout`)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill('ana@example.com')
  await dialog.locator('#login-password').fill('Senha@123')
  await dialog.getByRole('button', { name: 'Entrar' }).last().click()
  await page.getByRole('button', { name: 'Confirmar compra' }).waitFor()
  await page.getByRole('radio', { name: /Carteira principal/ }).waitFor()
  await page.getByTestId('checkout-total').waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
}

const rect = `(el) => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }
}`

const browser = await chromium.launch()
for (const [name, width, height, items] of [['1440', 1440, 900, DESKTOP], ['414', 414, 896, MOBILE]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  await openCheckout(page, items)
  await page.screenshot({ path: path.join(out, `pagamento-${name}.png`), fullPage: true })
  const metrics = await page.evaluate((src) => {
    const r = eval(src)
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Confirmar compra')
    return {
      h1: r(document.querySelector('h1')),
      form: r(document.querySelector('#checkout-form')),
      aside: r(document.querySelector('aside')),
      lines: [...document.querySelectorAll('aside ul[aria-label] > li')].map(r),
      confirmar: r(btn),
      total: r(document.querySelector('[data-testid=checkout-total]')),
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      pageH: document.documentElement.scrollHeight,
    }
  }, rect)
  console.log(name, JSON.stringify(metrics))

  if (name === '1440') {
    // Confirmação: conecta, revisa, envia e espera o recibo (liquidação simulada).
    await page.screenshot({ path: path.join(out, 'pagamento-conectado-prep.png') })
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    await page.getByRole('button', { name: 'Aprovar' }).click()
    await page.getByText(/Conectado:/).waitFor()
    await page.setViewportSize({ width: 1440, height: 1100 })
    await page.getByRole('button', { name: 'Confirmar compra' }).click()
    const review = page.getByRole('dialog', { name: 'Revisar pedido' })
    await review.waitFor()
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(out, 'revisao-1440.png') })
    await review.getByRole('button', { name: 'Enviar pedido' }).click()
    await page.getByText('Aguardando confirmação').waitFor()
    await page.screenshot({ path: path.join(out, 'aguardando-1440.png') })
    await page.getByRole('dialog', { name: 'Seus NFTs agora estão na sua carteira' }).waitFor({ timeout: 10000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: path.join(out, 'confirmacao-1440.png') })
    const m = await page.evaluate((src) => {
      const r = eval(src)
      const d = document.querySelector('[role=dialog]')
      return { dialog: r(d), overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth }
    }, rect)
    console.log('confirmacao', JSON.stringify(m))
  }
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
await sideBySide('cmp-pagamento-1440.png', await cropFig('desktop-pagamento.png', 0, 0, 1440, 800), await cropImpl('pagamento-1440.png', 0, 0, 1440, 800))
await sideBySide('cmp-pagamento-414.png', await cropFig('mobile-pagamento.png', 0, 0, 414, 896), await cropImpl('pagamento-414.png', 0, 0, 414, 896))
await sideBySide('cmp-confirmacao-1440.png', await cropFig('desktop-confirmacao.png', 400, 150, 640, 880), await cropImpl('confirmacao-1440.png', 400, 50, 640, 880))
