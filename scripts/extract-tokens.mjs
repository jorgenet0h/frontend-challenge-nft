// Extrai cores dominantes e amostras de pixel dos PNGs do Figma (2x) para docs/fidelidade/tokens.json.
// Coordenadas abaixo em px 1x (1440 de largura); o script multiplica por 2.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const figma = (f) => path.join(root, 'docs', 'figma', f)
const SCALE = 2

/**
 * Amostras: [nome, arquivo, x, y, w, h, rank] em px 1x. Retorna a cor mais frequente da região
 * (rank 0) ou a segunda (rank 1, útil para texto sobre fundo liso).
 */
const SAMPLES = [
  ['bg', 'desktop-inicio.png', 40, 300, 20, 20, 0],
  ['header-line', 'desktop-inicio.png', 700, 66, 2, 6, 1],
  ['surface', 'desktop-inicio.png', 125, 3050, 20, 20, 0],
  ['footer-band', 'desktop-inicio.png', 130, 3290, 200, 30, 0],
  ['primary', 'desktop-inicio.png', 185, 428, 90, 16, 0],
  ['on-primary', 'desktop-inicio.png', 185, 428, 90, 16, 1],
  ['text', 'desktop-inicio.png', 160, 185, 490, 40, 1],
  ['text-muted', 'desktop-inicio.png', 160, 315, 540, 60, 1],
  ['accent-text', 'desktop-inicio.png', 478, 1040, 60, 14, 1],
  ['old-price', 'desktop-inicio.png', 1165, 1040, 50, 14, 1],
  ['border', 'desktop-perfil.png', 456, 186, 10, 3, 1],
]

const px = async (file, x, y, w, h, rank) => {
  const { data } = await sharp(figma(file))
    .extract({ left: x * SCALE, top: y * SCALE, width: w * SCALE, height: h * SCALE })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const m = new Map()
  for (let i = 0; i < data.length; i += 3) {
    const k = '#' + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  const sorted = [...m.entries()].sort((p, q) => q[1] - p[1])
  return (sorted[rank] ?? sorted[0])[0]
}

/** Cores dominantes por histograma com quantização de 4 bits por canal. */
async function dominant(file, top = 12) {
  const { data, info } = await sharp(figma(file))
    .resize({ width: 360 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const bins = new Map()
  for (let i = 0; i < data.length; i += info.channels) {
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4)
    bins.set(key, (bins.get(key) ?? 0) + 1)
  }
  const total = data.length / info.channels
  return [...bins.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([k, n]) => {
      const c = [(k >> 8) & 15, (k >> 4) & 15, k & 15].map((v) => (v << 4) | 8)
      return { hex: '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''), share: +(n / total).toFixed(4) }
    })
}

const samples = {}
for (const [name, file, x, y, w, h, rank] of SAMPLES) samples[name] = { file, x, y, w, h, rank, hex: await px(file, x, y, w, h, rank) }

const dominantColors = {}
for (const f of ['desktop-inicio.png', 'desktop-detalhes.png', 'desktop-pagamento.png', 'mobile-inicio.png']) {
  dominantColors[f] = await dominant(f)
}

const out = { generatedFrom: 'docs/figma/*.png (2x)', scale: SCALE, samples, dominantColors }
await mkdir(path.join(root, 'docs', 'fidelidade'), { recursive: true })
await writeFile(path.join(root, 'docs', 'fidelidade', 'tokens.json'), JSON.stringify(out, null, 2) + '\n')
console.log(JSON.stringify({ samples: Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, v.hex])), dominantColors }, null, 1))
