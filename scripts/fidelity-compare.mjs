// Monta imagens de comparação (Figma em cima, implementação embaixo) em docs/fidelidade/cmp-*.png.
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fig = (f) => path.join(root, 'docs', 'figma', f)
const fid = (f) => path.join(root, 'docs', 'fidelidade', f)

/** Recorta do Figma 2x em coordenadas 1x e reduz a 1x. */
const figmaCrop = (file, x, y, w, h) =>
  sharp(fig(file)).extract({ left: x * 2, top: y * 2, width: w * 2, height: h * 2 }).resize({ width: w }).png().toBuffer()

async function stack(name, top, bottomPath) {
  const t = await sharp(top).metadata()
  const b = await sharp(bottomPath).metadata()
  const width = Math.max(t.width, b.width)
  const gap = 8
  await sharp({ create: { width, height: t.height + gap + b.height, channels: 3, background: '#ff00ff' } })
    .composite([
      { input: top, left: 0, top: 0 },
      { input: bottomPath, left: 0, top: t.height + gap },
    ])
    .png()
    .toFile(fid(name))
  console.log(name)
}

await stack('cmp-header-1440.png', await figmaCrop('desktop-inicio.png', 0, 0, 1440, 100), fid('header-1440.png'))
await stack('cmp-footer-1440.png', await figmaCrop('desktop-inicio.png', 0, 3020, 1440, 648), fid('footer-1440.png'))
// Mobile: o Figma não traz header de site nem footer; só a barra superior (busca + filtros) e a de navegação.
await stack('cmp-header-414.png', await sharp(fig('mobile-inicio.png')).extract({ left: 0, top: 0, width: 828, height: 380 }).resize({ width: 414 }).png().toBuffer(), fid('header-414.png'))
