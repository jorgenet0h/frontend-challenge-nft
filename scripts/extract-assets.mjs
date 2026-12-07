// Recorta as artes dos NFTs dos PNGs do Figma (2x) para public/nfts/.
// Cada região de busca (px 1x) contém a arte sobre fundo escuro; o script acha a caixa justa dos
// pixels claros, recorta e aplica cantos arredondados transparentes. Resolução limitada ao export 2x.
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const S = 2

/** [arquivo de saída, png de origem, x, y, w, h de busca em px 1x, raio em px 1x, lado final] */
const ART = [
  // Hero: maior resolução do macaco de óculos (450 px 1x = 900 px)
  ['emerald-ape-042', 'desktop-inicio.png', 860, 90, 470, 480, 24, 900],
  ['sage-nomad-009', 'desktop-inicio.png', 770, 715, 260, 260, 12, 500],
  ['neon-vessel-552', 'desktop-inicio.png', 1060, 715, 260, 260, 12, 500],
  ['cosmic-bloom-118', 'desktop-inicio.png', 770, 1135, 260, 260, 12, 500],
  ['violet-nomad-314', 'desktop-inicio.png', 770, 1135, 260, 260, 12, 500],
  ['ivory-baron-088', 'desktop-inicio.png', 1060, 715, 260, 260, 12, 500],
  ['golden-beat-207', 'desktop-inicio.png', 478, 1555, 260, 260, 12, 500],
  ['golden-signal-160', 'desktop-inicio.png', 478, 1555, 260, 260, 12, 500],
]

const isArt = (r, g, b) => r + g + b > 330 // fundo escuro do app é ~ (20,13,10); card (36,22,18)

async function crop([name, file, x, y, w, h, radius, side]) {
  const region = sharp(path.join(root, 'docs', 'figma', file)).extract({
    left: x * S, top: y * S, width: w * S, height: h * S,
  })
  const { data, info } = await region.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true })
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0
  for (let j = 0; j < info.height; j++) {
    for (let i = 0; i < info.width; i++) {
      const o = (j * info.width + i) * 3
      if (isArt(data[o], data[o + 1], data[o + 2])) {
        if (i < x0) x0 = i
        if (i > x1) x1 = i
        if (j < y0) y0 = j
        if (j > y1) y1 = j
      }
    }
  }
  const bw = x1 - x0 + 1
  const bh = y1 - y0 + 1
  const size = Math.min(bw, bh)
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius * S}" fill="#fff"/></svg>`,
  )
  const out = path.join(root, 'public', 'nfts', `${name}.png`)
  await sharp(path.join(root, 'docs', 'figma', file))
    .extract({ left: x * S + x0, top: y * S + y0, width: size, height: size })
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .resize(Math.min(side, size))
    .png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 })
    .toFile(out)
  console.log(name, `${bw}x${bh} ->`, Math.min(side, size))
}

await mkdir(path.join(root, 'public', 'nfts'), { recursive: true })
for (const a of ART) await crop(a)
