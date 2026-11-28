// Contraste WCAG 2.x dos pares de tokens (src/index.css). Uso: node scripts/contrast.mjs
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const tokens = Object.fromEntries([...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))

const lin = (c) => {
  c /= 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
export const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
// mistura `fg` com alfa sobre `bg`
const mix = (fg, bg, alpha) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(fg.slice(i, i + 2), 16) * alpha + parseInt(bg.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, '0')).join('')

// [texto, fundo, mínimo, descrição]
const T = tokens
const PAIRS = [
  ['foreground', 'background', 4.5, 'texto sobre fundo'],
  ['foreground', 'surface', 4.5, 'texto sobre superfície'],
  ['foreground', 'surface-strong', 4.5, 'texto sobre superfície forte'],
  ['muted', 'background', 4.5, 'texto secundário sobre fundo'],
  ['muted', 'surface', 4.5, 'texto secundário sobre superfície'],
  ['muted', 'surface-strong', 4.5, 'texto secundário sobre superfície forte'],
  ['accent', 'background', 4.5, 'destaque (preço, link) sobre fundo'],
  ['accent', 'surface', 4.5, 'destaque sobre superfície'],
  ['accent', 'surface-strong', 4.5, 'destaque sobre superfície forte'],
  ['primary-foreground', 'primary', 4.5, 'texto de botão primário'],
  ['primary-foreground', 'primary-hover', 4.5, 'texto de botão primário (hover)'],
  ['old-price', 'background', 4.5, 'preço antigo sobre fundo'],
  ['old-price', 'surface', 4.5, 'preço antigo sobre superfície'],
  ['danger', 'background', 4.5, 'erro sobre fundo'],
  ['danger', 'surface', 4.5, 'erro sobre superfície'],
  ['success', 'background', 4.5, 'sucesso sobre fundo'],
  ['success', 'surface', 4.5, 'sucesso sobre superfície'],
  ['line', 'background', 3, 'borda de controle (não texto) sobre fundo'],
  ['line', 'surface', 3, 'borda de controle sobre superfície'],
  ['accent', 'background', 3, 'anel de foco sobre fundo'],
  ['accent', 'surface', 3, 'anel de foco sobre superfície'],
  ['border', 'background', 3, 'borda de controle (token border, campos de login/cadastro)'],
  ['border', 'surface', 3, 'borda de controle com token border sobre superfície'],
]
let failed = 0
for (const [fg, bg, min, what] of PAIRS) {
  const r = ratio(T[fg], T[bg])
  const ok = r >= min
  if (!ok) failed++
  console.log(`${ok ? 'OK  ' : 'FALHA'} ${r.toFixed(2).padStart(5)} (min ${min}) ${fg} ${T[fg]} / ${bg} ${T[bg]}  ${what}`)
}
// Extras: opacidades usadas no código
for (const [fg, bg, alpha, what] of [['muted', 'background', 0.8, 'placeholder muted/80'], ['muted', 'surface', 0.7, 'placeholder muted/70 (valor antigo)'], ['muted', 'surface-strong', 0.7, 'placeholder muted/70 (valor antigo)'], ['muted', 'surface', 0.6, 'placeholder muted/60 (valor antigo)'], ['muted', 'surface-strong', 0.8, 'placeholder muted/80'], ['muted', 'surface', 0.8, 'placeholder muted/80']]) {
  const r = ratio(mix(T[fg], T[bg], alpha), T[bg])
  const legacy = what.includes('antigo')
  if (r < 4.5 && !legacy) failed++
  console.log(`${r >= 4.5 ? 'OK  ' : legacy ? 'ANTES' : 'FALHA'} ${r.toFixed(2).padStart(5)} (min 4.5) ${what} sobre ${bg}`)
}
// selos: success/danger sobre o próprio tom a 15% sobre o fundo
for (const k of ['success', 'danger']) {
  const r = ratio(T[k], mix(T[k], T.background, 0.15))
  if (r < 4.5) failed++
  console.log(`${r >= 4.5 ? 'OK  ' : 'FALHA'} ${r.toFixed(2).padStart(5)} (min 4.5) selo ${k}/15 sobre background`)
}
process.exitCode = failed ? 1 : 0
