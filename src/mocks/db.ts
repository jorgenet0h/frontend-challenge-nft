// Banco em memória com persistência em localStorage. Senhas nunca em claro:
// SHA-256 com sal por usuário (Web Crypto).
import type { CartItem, Nft, Order, Wallet } from '@/domain/schemas'
import { SEED_FAVORITES, SEED_TIME, SEED_USERS, SEED_WALLETS, buildNfts } from './fixtures'

export interface DbUser {
  id: string
  email: string
  name: string
  displayName: string
  username: string
  ensName: string | null
  avatarUrl: string | null
  salt: string
  passwordHash: string
  createdAt: string
}

export interface DbSession {
  token: string
  userId: string
  expiresAt: string
}

export interface DbOrder extends Order {
  userId: string
}

export interface Db {
  version: 1
  scenario: string
  users: DbUser[]
  sessions: DbSession[]
  nfts: Nft[]
  favorites: Record<string, string[]>
  carts: Record<string, { items: CartItem[]; couponCode: string | null }>
  wallets: Record<string, Wallet[]>
  orders: DbOrder[]
  idempotency: Record<string, Record<string, { fingerprint: string; orderId: string }>>
  seq: { event: number; order: number; user: number; wallet: number; token: number }
}

const STORAGE_KEY = 'kurio.mockdb.v1'

let state: Db | null = null

export function getDb(): Db {
  if (!state) throw new Error('Mock DB não inicializado: chame initDb() ou resetDb()')
  return state
}

export function isDbReady(): boolean {
  return state !== null
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function hashPassword(salt: string, password: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return toHex(new Uint8Array(digest))
}

export function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)))
}

async function seed(scenario: string): Promise<Db> {
  const users: DbUser[] = []
  for (const u of SEED_USERS) {
    users.push({
      id: u.id,
      email: u.email,
      name: u.name,
      displayName: u.displayName,
      username: u.username,
      ensName: u.ensName,
      avatarUrl: null,
      salt: u.salt,
      passwordHash: await hashPassword(u.salt, u.password),
      createdAt: SEED_TIME,
    })
  }
  return {
    version: 1,
    scenario,
    users,
    sessions: [],
    nfts: scenario === 'empty' ? [] : buildNfts(),
    favorites: scenario === 'empty' ? { user_ana: [], user_bruno: [] } : structuredClone(SEED_FAVORITES),
    carts: {},
    wallets: structuredClone(SEED_WALLETS),
    orders: [],
    idempotency: {},
    seq: { event: 0, order: 0, user: 0, wallet: 0, token: 0 },
  }
}

export function commit(): void {
  if (!state) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* storage indisponível ou cheio: segue só em memória */
  }
}

/** Restaura integralmente o cenário conhecido. */
export async function resetDb(scenario = 'default'): Promise<Db> {
  state = await seed(scenario)
  commit()
  return state
}

/** Carrega do localStorage (refresh) ou semeia. */
export async function initDb(scenario = 'default'): Promise<Db> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Db
      // Só o cenário "empty" muda a semente; os demais reaproveitam os dados persistidos.
      if (parsed.version === 1 && (parsed.scenario === 'empty') === (scenario === 'empty')) {
        state = parsed
        return state
      }
    }
  } catch {
    /* dados corrompidos: ressemeia */
  }
  return resetDb(scenario)
}
