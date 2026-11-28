// Dados fictícios determinísticos. Só src/mocks conhece estes valores.
import type { Network, Nft, Wallet } from '@/domain/schemas'

export const SEED_TIME = '2026-01-01T00:00:00.000Z'

export const NETWORK_FEES: Record<Network, string> = {
  ethereum: '0.016',
  polygon: '0.002',
  base: '0.001',
}

export const EXPLORERS: Record<Network, string> = {
  ethereum: 'https://etherscan.io/tx/',
  polygon: 'https://polygonscan.com/tx/',
  base: 'https://basescan.org/tx/',
}

export interface CouponDef {
  code: string
  kind: 'percent' | 'fixed'
  /** bps para percent; ETH decimal para fixed */
  value: number | string
  expiresAt: string
}

export const COUPONS: CouponDef[] = [
  { code: 'WELCOME10', kind: 'percent', value: 1000, expiresAt: '2099-12-31T23:59:59.000Z' },
  { code: 'SAVE005', kind: 'fixed', value: '0.05', expiresAt: '2099-12-31T23:59:59.000Z' },
  { code: 'SUMMER20', kind: 'percent', value: 2000, expiresAt: '2020-03-01T00:00:00.000Z' },
]

export interface SeedUser {
  id: string
  email: string
  password: string
  salt: string
  name: string
  displayName: string
  username: string
  ensName: string | null
}

export const SEED_USERS: SeedUser[] = [
  {
    id: 'user_ana',
    email: 'ana@example.com',
    password: 'Senha@123',
    salt: 'a1f4c0de5eed0001',
    name: 'Ana Souza',
    displayName: 'Ana',
    username: 'ana_souza',
    ensName: 'ana.eth',
  },
  {
    id: 'user_bruno',
    email: 'bruno@example.com',
    password: 'Senha@456',
    salt: 'b2e5d1ef6ffe0002',
    name: 'Bruno Lima',
    displayName: 'Bruno',
    username: 'bruno_lima',
    ensName: null,
  },
]

export const SEED_WALLETS: Record<string, Wallet[]> = {
  user_ana: [
    {
      id: 'wallet_ana_1',
      label: 'Carteira principal',
      address: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      ensName: 'ana.eth',
      kind: 'primary',
      network: 'ethereum',
      referralCode: null,
    },
  ],
  user_bruno: [],
}

export const SEED_FAVORITES: Record<string, string[]> = {
  user_ana: ['nft-001', 'nft-003'],
  user_bruno: [],
}

// ---------- NFTs ----------
interface BaseNft {
  name: string
  number: number
  collection: string
  price: string
  oldPrice?: string
  attributes: string[]
  category: string
}

const BASE: BaseNft[] = [
  { name: 'Emerald Ape', number: 42, collection: 'Kurio Apes', price: '1.19', attributes: ['Óculos', 'Esmeralda', 'Raro'], category: 'Colecionáveis' },
  { name: 'Sage Nomad', number: 9, collection: 'Nomads', price: '1.69', attributes: ['Capuz', 'Sálvia', 'Comum'], category: 'Arte' },
  { name: 'Neon Vessel', number: 552, collection: 'Vessels', price: '1.99', oldPrice: '2.29', attributes: ['Neon', 'Casco', 'Épico'], category: 'Arte' },
  { name: 'Cosmic Bloom', number: 118, collection: 'Blooms', price: '1.29', attributes: ['Flor', 'Cósmico', 'Raro'], category: 'Arte' },
  { name: 'Violet Nomad', number: 314, collection: 'Nomads', price: '1.39', attributes: ['Capuz', 'Violeta', 'Comum'], category: 'Arte' },
  { name: 'Ivory Baron', number: 88, collection: 'Barons', price: '1.79', attributes: ['Cartola', 'Marfim', 'Raro'], category: 'Colecionáveis' },
  { name: 'Golden Beat', number: 207, collection: 'Golden Series', price: '0.99', attributes: ['Ritmo', 'Dourado', 'Comum'], category: 'Música' },
  { name: 'Golden Signal', number: 160, collection: 'Golden Series', price: '0.39', attributes: ['Sinal', 'Dourado', 'Comum'], category: 'Música' },
]

const WORDS_A = ['Amber', 'Azure', 'Crimson', 'Onyx', 'Jade', 'Coral', 'Silver', 'Lunar', 'Solar', 'Mystic']
const WORDS_B = ['Ape', 'Nomad', 'Vessel', 'Bloom', 'Baron', 'Beat', 'Signal', 'Fox', 'Orbit', 'Totem']
const COLLECTIONS = ['Kurio Apes', 'Nomads', 'Vessels', 'Blooms', 'Barons', 'Golden Series']
const CATEGORIES = ['Arte', 'Colecionáveis', 'Música', 'Fotografia', 'Esportes']
const RARITIES = ['Comum', 'Raro', 'Épico', 'Lendário']
const TRAITS = ['Óculos', 'Capuz', 'Neon', 'Cartola', 'Flor', 'Casco', 'Ritmo', 'Sinal']

export const NFT_COUNT = 48

function centisToEth(centis: number): string {
  return `${Math.floor(centis / 100)}.${String(centis % 100).padStart(2, '0')}`
}

/** Arte de placeholder determinística (SVG inline). */
export function placeholderImage(seed: number): string {
  const hue = (seed * 47) % 360
  const hue2 = (hue + 60) % 360
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hue} 70% 55%)"/><stop offset="1" stop-color="hsl(${hue2} 70% 30%)"/>` +
    `</linearGradient></defs><rect width="400" height="400" fill="url(#g)"/>` +
    `<circle cx="${120 + (seed % 5) * 40}" cy="${140 + (seed % 3) * 50}" r="${60 + (seed % 4) * 15}" fill="hsl(${hue2} 80% 75% / .55)"/>` +
    `</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

function slug(name: string, number: number): string {
  return `${name.toLowerCase().replace(/\s+/g, '-')}-${String(number).padStart(3, '0')}`
}

export function buildNfts(): Nft[] {
  const nfts: Nft[] = []
  for (let i = 0; i < NFT_COUNT; i++) {
    const given = BASE[i]
    const n = i + 1
    const base: BaseNft = given ?? {
      name: `${WORDS_A[i % WORDS_A.length]} ${WORDS_B[(i * 3) % WORDS_B.length]}`,
      number: 100 + ((i * 53) % 880),
      collection: COLLECTIONS[i % COLLECTIONS.length]!,
      price: centisToEth(19 + ((i * 37) % 260)),
      oldPrice: i % 6 === 0 ? centisToEth(19 + ((i * 37) % 260) + 30) : undefined,
      attributes: [TRAITS[i % TRAITS.length]!, WORDS_A[(i * 7) % WORDS_A.length]!, RARITIES[i % RARITIES.length]!],
      category: CATEGORIES[i % CATEGORIES.length]!,
    }
    const id = `nft-${String(n).padStart(3, '0')}`
    // Disponibilidade: os 8 primeiros abertos; depois há edições esgotadas.
    let a1 = 1
    let a10 = 10
    let a50 = 40 - (i % 7)
    if (i >= 8) {
      if (i % 5 === 0) a1 = 0
      if (i % 7 === 0) a10 = 0
      if (i === 20 || i === 33) {
        a1 = 0
        a10 = 0
        a50 = 0
      }
    }
    nfts.push({
      id,
      name: base.name,
      number: base.number,
      collection: base.collection,
      category: base.category,
      image: i < BASE.length ? `/nfts/${slug(base.name, base.number)}.png` : placeholderImage(i),
      description: `${base.name} #${String(base.number).padStart(3, '0')} faz parte da coleção ${base.collection}. Obra digital única, com registro simulado nesta demonstração.`,
      priceEth: base.price,
      oldPriceEth: base.oldPrice ?? null,
      attributes: base.attributes,
      editions: [
        { id: 'ed-1-1', label: '1/1', supply: 1, available: a1 },
        { id: 'ed-1-10', label: '1/10', supply: 10, available: a10 },
        { id: 'ed-1-50', label: '1/50', supply: 50, available: a50 },
      ],
      maxPerOrder: 10 + (i % 3),
      version: 1,
      listedAt: new Date(Date.parse(SEED_TIME) - i * 3_600_000).toISOString(),
      trending: i % 3 === 0,
      isNew: i < 16,
    })
  }
  return nfts
}
