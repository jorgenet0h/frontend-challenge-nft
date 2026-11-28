// Auditoria de acessibilidade e responsividade (axe-core + medidas) em todas as telas.
// Uso: com `npm run dev` rodando (ou BASE_URL=...): node scripts/a11y-audit.mjs [saida.json]
// Para cada tela e largura (390, 768, 1440): violações axe (wcag2a/aa, 2.1 a/aa, best-practice),
// overflow horizontal e, em 320 e 640 px (400% e 200% de zoom sobre 1280 px), overflow e conteúdo cortado.
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { chromium } from '@playwright/test'

const require = createRequire(import.meta.url)
const axeSource = await readFile(require.resolve('axe-core/axe.min.js'), 'utf8')
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const outFile = process.argv[2]

const ITEMS = [
  { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 },
  { nftId: 'nft-005', editionId: 'ed-1-50', quantity: 1 },
]

async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => !document.querySelector('[data-slot=skeleton]'), null, { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(500)
}

async function runAxe(page) {
  await page.evaluate(axeSource)
  return page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    })
    return r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
      sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary ?? '').split('\n').slice(1, 3).join(' | ')),
    }))
  })
}

const measure = (page) =>
  page.evaluate(() => {
    const doc = document.documentElement
    const vw = doc.clientWidth
    const overflowX = doc.scrollWidth - vw
    const wide = []
    const clipped = []
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.position === 'fixed') continue
      if (el.closest('.sr-only') || cs.clip === 'rect(0px, 0px, 0px, 0px)') continue
      if (r.right > vw + 1 && !el.closest('[data-allow-scroll]')) {
        // ignora conteúdo dentro de contêiner com rolagem própria
        let p = el.parentElement
        let scrollable = false
        while (p && p !== document.body) {
          const o = getComputedStyle(p).overflowX
          if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) scrollable = true
          p = p.parentElement
        }
        if (!scrollable) wide.push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''))
      }
      if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis') {
        clipped.push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''))
      }
    }
    return { overflowX, wide: [...new Set(wide)].slice(0, 5), clipped: [...new Set(clipped)].slice(0, 5) }
  })

async function nav(page, path) {
  await page.evaluate((p) => {
    history.pushState({}, '', p)
    dispatchEvent(new PopStateEvent('popstate'))
  }, path)
  await page.waitForTimeout(300)
}

async function login(page, redirect) {
  await page.goto(`${base}/?auth=login&redirect=${encodeURIComponent(redirect)}`)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill('ana@example.com')
  await dialog.locator('#login-password').fill('Senha@123')
  await dialog.getByRole('button', { name: 'Entrar' }).last().click()
}

/** Cada tela: nome, preparo (retorna depois de a tela estar pronta). */
const SCREENS = [
  { name: 'inicio', prep: (p) => nav(p, '/') },
  { name: 'detalhe', prep: (p) => nav(p, '/nft/nft-001') },
  { name: 'carrinho', prep: (p) => nav(p, '/cart') },
  { name: 'checkout', prep: (p) => nav(p, '/checkout') },
  { name: 'pedido-pendente', prep: async (p) => {
      await nav(p, '/checkout')
      await p.getByRole('button', { name: 'Confirmar compra' }).waitFor()
      await p.evaluate(() => window.__mock.setAutoSettle(false))
      await p.getByRole('button', { name: 'Conectar carteira' }).click()
      await p.getByRole('button', { name: 'Aprovar' }).click()
      await p.getByText(/Conectado:/).waitFor()
      await p.getByRole('button', { name: 'Confirmar compra' }).click()
      await p.getByRole('dialog', { name: 'Revisar pedido' }).getByRole('button', { name: 'Enviar pedido' }).click()
      await p.getByText('Aguardando confirmação').waitFor()
    } },
  { name: 'pedido-recibo', prep: async (p) => {
      const id = p.url().split('/order/')[1]
      await p.evaluate((i) => window.__mock.settleOrder(i, 'confirmed'), id)
      await p.getByRole('dialog', { name: 'Seus NFTs agora estão na sua carteira' }).waitFor({ timeout: 10000 })
    } },
  { name: 'perfil', prep: (p) => nav(p, '/profile') },
  { name: 'carteiras', prep: (p) => nav(p, '/wallets') },
  { name: '404', prep: (p) => nav(p, '/pagina-que-nao-existe') },
  { name: 'modal-login', prep: async (p) => { await nav(p, '/?auth=login') } },
  { name: 'modal-cadastro', prep: async (p) => { await nav(p, '/?auth=register') } },
]

const browser = await chromium.launch()
const report = []
for (const width of [390, 768, 1440]) {
  const ctx = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 } })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1`)
  await page.evaluate((v) => localStorage.setItem('kurio.guestcart', JSON.stringify(v)), ITEMS)
  await login(page, '/checkout')
  await page.getByRole('button', { name: 'Confirmar compra' }).waitFor()
  for (const screen of SCREENS) {
    try {
      await screen.prep(page)
      await settle(page)
      const violations = await runAxe(page)
      const m = await measure(page)
      // zoom: 1280 px a 200% e 400% equivalem a 640 e 320 px CSS
      const zoom = {}
      if (width === 1440) {
        for (const w of [640, 320]) {
          await page.setViewportSize({ width: w, height: 800 })
          await page.waitForTimeout(250)
          zoom[`${1280 / w * 100}%`] = await measure(page)
        }
        await page.setViewportSize({ width, height: 900 })
        await page.waitForTimeout(200)
      }
      report.push({ screen: screen.name, width, overflowX: m.overflowX, wide: m.wide, clipped: m.clipped, violations, zoom })
      console.log(`${width} ${screen.name}: overflow ${m.overflowX}, axe ${violations.length}${violations.length ? ' [' + violations.map((v) => `${v.id}x${v.nodes}`).join(', ') + ']' : ''}`)
      if (Object.keys(zoom).length) console.log('   zoom', JSON.stringify(zoom))
    } catch (e) {
      report.push({ screen: screen.name, width, error: String(e).split('\n')[0] })
      console.log(`${width} ${screen.name}: ERRO ${String(e).split('\n')[0]}`)
    }
  }
  await ctx.close()
}
await browser.close()
if (outFile) await writeFile(outFile, JSON.stringify(report, null, 2))
