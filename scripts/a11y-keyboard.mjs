// Verificações de teclado/foco em Chromium real: skip link, foco visível, foco preso e retorno do foco
// em Dialog, Sheet e Dropdown, e títulos por rota. Uso: com `npm run dev` rodando: node scripts/a11y-keyboard.mjs
import { chromium } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'OK  ' : 'FALHA'} ${name}${detail ? ' — ' + detail : ''}`)
}

const insideDialog = (page) => page.evaluate(() => !!document.activeElement?.closest('[role=dialog],[role=menu],[data-radix-popper-content-wrapper]'))
const focusDesc = (page) => page.evaluate(() => {
  const el = document.activeElement
  return el ? `${el.tagName.toLowerCase()}[${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 20) ?? ''}]` : 'nenhum'
})

const browser = await chromium.launch()

// ---------- desktop ----------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1`)
  await page.getByRole('list', { name: 'NFTs do catálogo' }).waitFor()

  // skip link
  await page.keyboard.press('Tab')
  console.log('1o foco:', await focusDesc(page))
  const skipVisible = await page.evaluate(() => {
    const el = document.activeElement
    const r = el.getBoundingClientRect()
    return el.textContent.trim() === 'Pular para o conteúdo' && r.width > 1 && r.height > 1 && r.top >= 0
  })
  check('Skip link é o primeiro foco e fica visível', skipVisible)
  await page.keyboard.press('Enter')
  const mainFocused = await page.evaluate(() => location.hash === '#conteudo')
  check('Skip link leva a #conteudo', mainFocused)

  // foco visível em 40 paradas de Tab
  await page.goto(`${base}/`)
  await page.getByRole('list', { name: 'NFTs do catálogo' }).waitFor()
  let invisible = []
  const stops = new Set()
  for (let i = 0; i < 70; i++) {
    await page.keyboard.press('Tab')
    const info = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const cs = getComputedStyle(el)
      const hasOutline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0
      const hasShadow = cs.boxShadow !== 'none'
      const label = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 25) || el.tagName
      return { label: `${el.tagName.toLowerCase()}:${label}`, visible: hasOutline || hasShadow }
    })
    if (!info) break
    stops.add(info.label)
    if (!info.visible) invisible.push(info.label)
  }
  check('Foco visível em todas as paradas de Tab (70 primeiras)', invisible.length === 0, `${stops.size} paradas distintas; sem indicador: ${invisible.join(', ') || 'nenhuma'}`)

  // Dialog de login: foco preso e retorno
  await page.goto(`${base}/?reset=1`)
  await page.getByRole('list', { name: 'NFTs do catálogo' }).waitFor()
  const entrar = page.getByRole('button', { name: 'Entrar' }).first()
  await entrar.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').waitFor()
  let escaped = false
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab')
    if (!(await insideDialog(page))) escaped = true
  }
  check('Dialog de login prende o foco (20 Tabs)', !escaped)
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Shift+Tab')
    if (!(await insideDialog(page))) escaped = true
  }
  check('Dialog de login prende o foco (20 Shift+Tabs)', !escaped)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  const back = await page.evaluate(() => document.activeElement?.tagName === 'BUTTON' && document.activeElement.textContent.includes('Entrar'))
  check('Fechar o dialog com Esc devolve o foco ao botão "Entrar"', Boolean(back), await focusDesc(page))

  // Dropdown do usuário (logado)
  await page.goto(`${base}/?auth=login`)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill('ana@example.com')
  await dialog.locator('#login-password').fill('Senha@123')
  await dialog.getByRole('button', { name: 'Entrar' }).last().click()
  await dialog.waitFor({ state: 'hidden' })
  const userBtn = page.locator('header button[aria-haspopup=menu]')
  await userBtn.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('menu').waitFor()
  check('Menu do usuário abre por teclado e foca um item', await page.evaluate(() => !!document.activeElement?.closest('[role=menu]')))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Escape')
  await page.getByRole('menu').waitFor({ state: 'hidden' })
  check('Esc fecha o menu e devolve o foco ao botão do usuário', await page.evaluate(() => document.activeElement?.getAttribute('aria-haspopup') === 'menu'), await focusDesc(page))

  // Títulos por rota (navegação no cliente)
  const titles = {}
  for (const [route, wait] of [['/', null], ['/nft/nft-001', null], ['/cart', null], ['/checkout', null], ['/profile', null], ['/wallets', null], ['/rota-inexistente', null]]) {
    await page.evaluate((p) => {
      history.pushState({}, '', p)
      dispatchEvent(new PopStateEvent('popstate'))
    }, route)
    await page.waitForTimeout(700)
    titles[route] = await page.title()
  }
  console.log('Títulos:', JSON.stringify(titles))
  check('Cada rota tem um título distinto', new Set(Object.values(titles)).size === Object.keys(titles).length)
  check('Troca de rota move o foco para <main>', await page.evaluate(() => document.activeElement?.id === 'conteudo'))
  check('Troca de rota é anunciada em role=status', (await page.getByTestId('route-announcer').textContent()).length > 0, await page.getByTestId('route-announcer').textContent())
  await ctx.close()
}

// ---------- mobile (390): Sheet de filtros e menu ----------
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  await page.goto(`${base}/?reset=1`)
  await page.getByRole('list', { name: 'NFTs do catálogo' }).waitFor()
  const filtros = page.getByRole('button', { name: 'Filtros' })
  await filtros.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').waitFor()
  let escaped = false
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    if (!(await insideDialog(page))) escaped = true
  }
  check('Sheet de filtros prende o foco (25 Tabs)', !escaped)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  check('Fechar o Sheet devolve o foco ao botão "Filtros"', await page.evaluate(() => document.activeElement?.tagName === 'BUTTON' && document.activeElement.textContent.includes('Filtros')), await focusDesc(page))

  const menu = page.getByRole('button', { name: /menu/i }).first()
  await menu.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').waitFor()
  escaped = false
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab')
    if (!(await insideDialog(page))) escaped = true
  }
  check('Menu mobile (Sheet) prende o foco', !escaped)
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  check('Fechar o menu mobile devolve o foco ao botão de menu', await page.evaluate(() => /menu/i.test(document.activeElement?.getAttribute('aria-label') ?? '')), await focusDesc(page))
  await ctx.close()
}
await browser.close()
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} verificações ok`)
process.exitCode = failed.length ? 1 : 0
