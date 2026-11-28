// Regras de negócio do marketplace simulado. Independente de HTTP e de socket.
// Há uma única porta de mutação de NFT (mutateNft), que publica nft.updated.
import {
  AVATAR_MAX_BYTES,
  AVATAR_MIME_TYPES,
  type Cart,
  type CartItem,
  type CreateOrderInput,
  type Network,
  type Nft,
  type NftListQuery,
  type NftListResponse,
  type NftFacets,
  type NftUpdatedEvent,
  type Order,
  type OrderUpdatedEvent,
  type Quote,
  type Receipt,
  type Session,
  type UpdateProfileInput,
  type UpdateWalletInput,
  type User,
  type Wallet,
  type WalletInput,
} from '@/domain/schemas'
import { formatEth, minWei, mulWei, parseEth, percentBps, subWei, sumWei } from '@/lib/eth'
import { commit, getDb, hashPassword, randomHex, type DbOrder, type DbUser } from './db'
import { COUPONS, EXPLORERS, NETWORK_FEES } from './fixtures'

export class EngineError extends Error {
  status: number
  code: string
  fields: Record<string, string> | undefined
  details: unknown

  constructor(
    status: number,
    code: string,
    message: string,
    extra: { fields?: Record<string, string>; details?: unknown } = {},
  ) {
    super(message)
    this.name = 'EngineError'
    this.status = status
    this.code = code
    this.fields = extra.fields
    this.details = extra.details
  }
}

const SESSION_TTL_MS = 60 * 60 * 1000

export const now = () => Date.now()
const isoNow = () => new Date(now()).toISOString()

// ---------- Eventos ----------
export type EngineEvent =
  | { name: 'nft.updated'; payload: NftUpdatedEvent }
  | { name: 'order.updated'; payload: OrderUpdatedEvent }

const listeners = new Set<(event: EngineEvent) => void>()

export function onEngineEvent(listener: (event: EngineEvent) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function emit(event: EngineEvent) {
  for (const l of [...listeners]) l(event)
}

function nextEventId(): string {
  const db = getDb()
  db.seq.event += 1
  return `evt-${String(db.seq.event).padStart(6, '0')}`
}

// ---------- Hash determinístico (quoteId, txHash) ----------
function cyrb53(str: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

function hex64(str: string): string {
  let out = ''
  for (let i = 0; out.length < 64; i++) out += cyrb53(str, i).toString(16).padStart(14, '0')
  return out.slice(0, 64)
}

// ---------- Auth ----------
function publicUser(u: DbUser): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    displayName: u.displayName,
    username: u.username,
    ensName: u.ensName,
    avatarUrl: u.avatarUrl,
  }
}

function newSession(userId: string): { token: string; expiresAt: string } {
  const db = getDb()
  db.seq.token += 1
  const token = `tok_${randomHex(12)}`
  const expiresAt = new Date(now() + SESSION_TTL_MS).toISOString()
  db.sessions.push({ token, userId, expiresAt })
  return { token, expiresAt }
}

export function authenticate(token: string | null): DbUser {
  if (!token) throw new EngineError(401, 'SESSION_INVALID', 'Sessão inválida. Entre novamente.')
  const db = getDb()
  const session = db.sessions.find((s) => s.token === token)
  if (!session) throw new EngineError(401, 'SESSION_INVALID', 'Sessão inválida. Entre novamente.')
  if (Date.parse(session.expiresAt) <= now()) {
    throw new EngineError(401, 'SESSION_EXPIRED', 'Sua sessão expirou. Entre novamente.')
  }
  const user = db.users.find((u) => u.id === session.userId)
  if (!user) throw new EngineError(401, 'SESSION_INVALID', 'Sessão inválida. Entre novamente.')
  return user
}

/** Usuário dono de um token válido, sem lançar (usado pelo socket). */
export function userIdForToken(token: string | null | undefined): string | null {
  try {
    return authenticate(token ?? null).id
  } catch {
    return null
  }
}

export function sessionInfo(user: DbUser, token: string) {
  const s = getDb().sessions.find((x) => x.token === token)
  return { expiresAt: s?.expiresAt ?? isoNow(), user: publicUser(user) }
}

export async function register(input: { name: string; email: string; password: string }): Promise<Session> {
  const db = getDb()
  const email = input.email.toLowerCase()
  if (db.users.some((u) => u.email === email)) {
    throw new EngineError(409, 'EMAIL_TAKEN', 'Este e-mail já está cadastrado', {
      fields: { email: 'Este e-mail já está cadastrado' },
    })
  }
  db.seq.user += 1
  const salt = randomHex(8)
  const base = email.split('@')[0]!.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 16).padEnd(3, '_')
  let username = base
  for (let i = 2; db.users.some((u) => u.username === username); i++) username = `${base}${i}`
  const user: DbUser = {
    id: `user_${String(db.seq.user).padStart(3, '0')}`,
    email,
    name: input.name,
    displayName: input.name.split(' ')[0]!,
    username,
    ensName: null,
    avatarUrl: null,
    salt,
    passwordHash: await hashPassword(salt, input.password),
    createdAt: isoNow(),
  }
  db.users.push(user)
  db.favorites[user.id] = []
  db.wallets[user.id] = []
  const session = newSession(user.id)
  commit()
  return { ...session, user: publicUser(user) }
}

export async function login(input: { email: string; password: string }): Promise<Session> {
  const db = getDb()
  const user = db.users.find((u) => u.email === input.email.toLowerCase())
  const hash = user ? await hashPassword(user.salt, input.password) : null
  if (!user || hash !== user.passwordHash) {
    throw new EngineError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos')
  }
  const session = newSession(user.id)
  commit()
  return { ...session, user: publicUser(user) }
}

export function logout(token: string): void {
  const db = getDb()
  db.sessions = db.sessions.filter((s) => s.token !== token)
  commit()
}

/** Expira imediatamente todas as sessões (o token passa a responder SESSION_EXPIRED). */
export function expireSessions(): void {
  const db = getDb()
  const past = new Date(now() - 1000).toISOString()
  for (const s of db.sessions) s.expiresAt = past
  commit()
}

// ---------- Catálogo ----------
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function listNfts(q: NftListQuery): NftListResponse {
  let items = [...getDb().nfts]
  if (q.q) {
    const needle = normalize(q.q)
    items = items.filter((n) =>
      normalize(`${n.name} ${n.number} ${n.collection} ${n.attributes.join(' ')}`).includes(needle),
    )
  }
  if (q.collection) items = items.filter((n) => n.collection === q.collection)
  if (q.category) items = items.filter((n) => n.category === q.category)
  if (q.minPrice) items = items.filter((n) => parseEth(n.priceEth) >= parseEth(q.minPrice!))
  if (q.maxPrice) items = items.filter((n) => parseEth(n.priceEth) <= parseEth(q.maxPrice!))
  if (q.availability === 'available') items = items.filter((n) => n.editions.some((e) => e.available > 0))
  if (q.tab === 'new') items = items.filter((n) => n.isNew)
  if (q.tab === 'trending') items = items.filter((n) => n.trending)

  const byPrice = (a: Nft, b: Nft) => {
    const d = parseEth(a.priceEth) - parseEth(b.priceEth)
    return d === 0n ? 0 : d < 0n ? -1 : 1
  }
  if (q.sort === 'price-asc') items.sort(byPrice)
  else if (q.sort === 'price-desc') items.sort((a, b) => byPrice(b, a))
  else if (q.sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name) || a.number - b.number)
  else items.sort((a, b) => b.listedAt.localeCompare(a.listedAt))

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / q.pageSize))
  const start = (q.page - 1) * q.pageSize
  return {
    items: items.slice(start, start + q.pageSize),
    total,
    page: q.page,
    pageSize: q.pageSize,
    totalPages,
    query: q,
  }
}

export function nftFacets(): NftFacets {
  const nfts = getDb().nfts
  const prices = nfts.map((n) => parseEth(n.priceEth))
  const min = prices.length ? prices.reduce((a, b) => (a < b ? a : b)) : 0n
  const max = prices.length ? prices.reduce((a, b) => (a > b ? a : b)) : 0n
  return {
    collections: [...new Set(nfts.map((n) => n.collection))].sort(),
    categories: [...new Set(nfts.map((n) => n.category))].sort(),
    minPriceEth: formatEth(min),
    maxPriceEth: formatEth(max),
  }
}

export function getNft(id: string): Nft {
  const nft = getDb().nfts.find((n) => n.id === id)
  if (!nft) throw new EngineError(404, 'NFT_NOT_FOUND', 'NFT não encontrado')
  return nft
}

export interface NftPatch {
  priceEth?: string
  oldPriceEth?: string | null
  /** editionId -> nova disponibilidade */
  editions?: Record<string, number>
}

/** ÚNICA porta de mutação de NFT: incrementa versão, persiste e publica nft.updated. */
export function mutateNft(id: string, patch: NftPatch): Nft {
  const nft = getNft(id)
  if (patch.priceEth !== undefined) {
    parseEth(patch.priceEth)
    nft.priceEth = patch.priceEth
  }
  if (patch.oldPriceEth !== undefined) {
    if (patch.oldPriceEth !== null) parseEth(patch.oldPriceEth)
    nft.oldPriceEth = patch.oldPriceEth
  }
  for (const [editionId, available] of Object.entries(patch.editions ?? {})) {
    const edition = nft.editions.find((e) => e.id === editionId)
    if (!edition) throw new EngineError(404, 'NOT_FOUND', `Edição ${editionId} não existe`)
    edition.available = Math.max(0, Math.floor(available))
  }
  nft.version += 1
  commit()
  emit({
    name: 'nft.updated',
    payload: {
      eventId: nextEventId(),
      type: 'nft.updated',
      resource: { type: 'nft', id: nft.id },
      version: nft.version,
      occurredAt: isoNow(),
      data: {
        nftId: nft.id,
        priceEth: nft.priceEth,
        oldPriceEth: nft.oldPriceEth,
        editions: nft.editions.map((e) => ({ editionId: e.id, available: e.available })),
      },
    },
  })
  return nft
}

// ---------- Favoritos ----------
export function listFavorites(userId: string) {
  return { nftIds: [...(getDb().favorites[userId] ?? [])] }
}

export function addFavorite(userId: string, nftId: string) {
  getNft(nftId)
  const db = getDb()
  const list = (db.favorites[userId] ??= [])
  if (!list.includes(nftId)) list.push(nftId)
  commit()
  return listFavorites(userId)
}

export function removeFavorite(userId: string, nftId: string) {
  const db = getDb()
  db.favorites[userId] = (db.favorites[userId] ?? []).filter((id) => id !== nftId)
  commit()
  return listFavorites(userId)
}

// ---------- Carrinho ----------
function cartOf(userId: string) {
  const db = getDb()
  return (db.carts[userId] ??= { items: [], couponCode: null })
}

export function getCart(userId: string): Cart {
  const c = cartOf(userId)
  return { items: c.items.map((i) => ({ ...i })), couponCode: c.couponCode }
}

function findEdition(nftId: string, editionId: string) {
  const nft = getNft(nftId)
  const edition = nft.editions.find((e) => e.id === editionId)
  if (!edition) throw new EngineError(404, 'NOT_FOUND', 'Edição não encontrada')
  return { nft, edition }
}

function assertQuantity(nft: Nft, available: number, quantity: number) {
  if (available <= 0) {
    throw new EngineError(409, 'AVAILABILITY_CONFLICT', 'Edição esgotada', { fields: { quantity: 'Edição esgotada' } })
  }
  if (quantity > available) {
    throw new EngineError(409, 'AVAILABILITY_CONFLICT', `Apenas ${available} disponível(is)`, {
      fields: { quantity: `Apenas ${available} disponível(is)` },
    })
  }
  if (quantity > nft.maxPerOrder) {
    throw new EngineError(422, 'QUANTITY_LIMIT', `Limite de ${nft.maxPerOrder} por pedido`, {
      fields: { quantity: `Limite de ${nft.maxPerOrder} por pedido` },
    })
  }
}

export function addCartItem(userId: string, item: CartItem): Cart {
  const { nft, edition } = findEdition(item.nftId, item.editionId)
  const cart = cartOf(userId)
  const existing = cart.items.find((i) => i.nftId === item.nftId && i.editionId === item.editionId)
  const quantity = (existing?.quantity ?? 0) + item.quantity
  assertQuantity(nft, edition.available, quantity)
  if (existing) existing.quantity = quantity
  else cart.items.push({ ...item })
  commit()
  return getCart(userId)
}

export function updateCartItem(userId: string, nftId: string, editionId: string, quantity: number): Cart {
  const { nft, edition } = findEdition(nftId, editionId)
  const existing = cartOf(userId).items.find((i) => i.nftId === nftId && i.editionId === editionId)
  if (!existing) throw new EngineError(404, 'NOT_FOUND', 'Item não está no carrinho')
  assertQuantity(nft, edition.available, quantity)
  existing.quantity = quantity
  commit()
  return getCart(userId)
}

export function removeCartItem(userId: string, nftId: string, editionId: string): Cart {
  const cart = cartOf(userId)
  cart.items = cart.items.filter((i) => !(i.nftId === nftId && i.editionId === editionId))
  commit()
  return getCart(userId)
}

function findCoupon(code: string) {
  const coupon = COUPONS.find((c) => c.code === code.trim().toUpperCase())
  if (!coupon) {
    throw new EngineError(422, 'COUPON_INVALID', 'Cupom inválido', { fields: { couponCode: 'Cupom inválido' } })
  }
  if (Date.parse(coupon.expiresAt) <= now()) {
    throw new EngineError(422, 'COUPON_EXPIRED', 'Cupom expirado', { fields: { couponCode: 'Cupom expirado' } })
  }
  return coupon
}

export function setCoupon(userId: string, code: string): Cart {
  const coupon = findCoupon(code)
  cartOf(userId).couponCode = coupon.code
  commit()
  return getCart(userId)
}

export function clearCoupon(userId: string): Cart {
  cartOf(userId).couponCode = null
  commit()
  return getCart(userId)
}

/** Merge do carrinho de visitante: soma quantidades limitando a estoque e limite por pedido. */
export function mergeCart(userId: string, items: CartItem[]): Cart {
  const cart = cartOf(userId)
  for (const item of items) {
    const nft = getDb().nfts.find((n) => n.id === item.nftId)
    const edition = nft?.editions.find((e) => e.id === item.editionId)
    if (!nft || !edition) continue
    const existing = cart.items.find((i) => i.nftId === item.nftId && i.editionId === item.editionId)
    const quantity = Math.min((existing?.quantity ?? 0) + item.quantity, edition.available, nft.maxPerOrder)
    if (quantity <= 0) continue
    if (existing) existing.quantity = quantity
    else cart.items.push({ nftId: item.nftId, editionId: item.editionId, quantity })
  }
  commit()
  return getCart(userId)
}

// ---------- Cotação ----------
export function computeQuote(input: { items: CartItem[]; couponCode?: string | null; network: Network }): Quote {
  const items = input.items.map((i) => {
    const { nft, edition } = findEdition(i.nftId, i.editionId)
    const line = mulWei(parseEth(nft.priceEth), i.quantity)
    let issue: Quote['items'][number]['issue'] = null
    if (edition.available <= 0) issue = 'SOLD_OUT'
    else if (i.quantity > edition.available) issue = 'INSUFFICIENT_STOCK'
    else if (i.quantity > nft.maxPerOrder) issue = 'LIMIT_EXCEEDED'
    return {
      nftId: nft.id,
      editionId: edition.id,
      name: `${nft.name} #${String(nft.number).padStart(3, '0')}`,
      editionLabel: edition.label,
      image: nft.image,
      quantity: i.quantity,
      unitPriceEth: nft.priceEth,
      lineTotalEth: formatEth(line),
      available: edition.available,
      maxPerOrder: nft.maxPerOrder,
      issue,
      _line: line,
    }
  })
  const subtotal = sumWei(items.map((i) => i._line))
  let discount = 0n
  let couponCode: string | null = null
  if (input.couponCode) {
    const coupon = findCoupon(input.couponCode)
    couponCode = coupon.code
    discount =
      coupon.kind === 'percent'
        ? percentBps(subtotal, coupon.value as number)
        : minWei(parseEth(coupon.value as string), subtotal)
  }
  const fee = items.length ? parseEth(NETWORK_FEES[input.network]) : 0n
  const total = subWei(subtotal, discount) + fee

  const fingerprint = JSON.stringify({
    items: items
      .map((i) => [i.nftId, i.editionId, i.quantity, i.unitPriceEth, i.available])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[1]).localeCompare(String(b[1]))),
    couponCode,
    discount: discount.toString(),
    network: input.network,
    fee: fee.toString(),
    total: total.toString(),
  })

  return {
    quoteId: `q_${cyrb53(fingerprint).toString(16).padStart(14, '0')}`,
    items: items.map(({ _line, ...rest }) => {
      void _line
      return rest
    }),
    subtotalEth: formatEth(subtotal),
    discountEth: formatEth(discount),
    couponCode,
    network: input.network,
    networkFeeEth: formatEth(fee),
    totalEth: formatEth(total),
    valid: items.every((i) => i.issue === null),
  }
}

// ---------- Pedidos ----------
function toOrder(o: DbOrder): Order {
  const { userId: _userId, ...order } = o
  void _userId
  return structuredClone(order)
}

function canonicalInput(input: CreateOrderInput & { network: Network }): string {
  const items = [...input.items]
    .map((i) => [i.nftId, i.editionId, i.quantity] as const)
    .sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]))
  return JSON.stringify({
    items,
    couponCode: input.couponCode ? input.couponCode.toUpperCase() : null,
    network: input.network,
    walletId: input.walletId,
    collector: [input.collector.name, input.collector.email],
  })
}

export function createOrder(
  userId: string,
  idempotencyKey: string,
  input: CreateOrderInput & { network: Network },
): { order: Order; replayed: boolean } {
  const db = getDb()
  const fingerprint = canonicalInput(input)
  const records = (db.idempotency[userId] ??= {})
  const record = records[idempotencyKey]
  if (record) {
    if (record.fingerprint !== fingerprint) {
      throw new EngineError(409, 'IDEMPOTENCY_CONFLICT', 'A chave de idempotência já foi usada com outro conteúdo')
    }
    const existing = db.orders.find((o) => o.id === record.orderId)!
    return { order: toOrder(existing), replayed: true }
  }

  const wallet = (db.wallets[userId] ?? []).find((w) => w.id === input.walletId)
  if (!wallet) {
    throw new EngineError(422, 'WALLET_REQUIRED', 'Cadastre ou selecione uma carteira', {
      fields: { walletId: 'Cadastre ou selecione uma carteira' },
    })
  }

  const quote = computeQuote(input)
  if (!quote.valid) {
    throw new EngineError(409, 'AVAILABILITY_CONFLICT', 'Alguns itens não estão mais disponíveis', {
      details: { quote },
    })
  }
  if (quote.quoteId !== input.quoteId) {
    throw new EngineError(409, 'QUOTE_CHANGED', 'Os valores mudaram. Revise e confirme novamente.', {
      details: { quote },
    })
  }

  db.seq.order += 1
  const id = `ord-${String(db.seq.order).padStart(5, '0')}`
  const txHash = `0x${hex64(`${id}:${quote.quoteId}`)}`
  const receipt: Receipt = {
    items: quote.items.map((i) => ({
      nftId: i.nftId,
      editionId: i.editionId,
      name: i.name,
      editionLabel: i.editionLabel,
      image: i.image,
      quantity: i.quantity,
      unitPriceEth: i.unitPriceEth,
      lineTotalEth: i.lineTotalEth,
    })),
    subtotalEth: quote.subtotalEth,
    discountEth: quote.discountEth,
    couponCode: quote.couponCode,
    network: quote.network,
    networkFeeEth: quote.networkFeeEth,
    totalEth: quote.totalEth,
    txHash,
    explorerUrl: `${EXPLORERS[quote.network]}${txHash}`,
    wallet: { id: wallet.id, label: wallet.label, address: wallet.address },
    collector: { name: input.collector.name, email: input.collector.email },
  }
  const stamp = isoNow()
  const order: DbOrder = {
    id,
    userId,
    status: 'pending',
    createdAt: stamp,
    updatedAt: stamp,
    version: 1,
    declineReason: null,
    receipt,
  }
  db.orders.push(order)
  records[idempotencyKey] = { fingerprint, orderId: id }
  // Reserva o estoque pela porta única de mutação.
  for (const i of receipt.items) {
    const edition = getNft(i.nftId).editions.find((e) => e.id === i.editionId)!
    mutateNft(i.nftId, { editions: { [i.editionId]: edition.available - i.quantity } })
  }
  commit()
  return { order: toOrder(order), replayed: false }
}

export function getOrder(userId: string, id: string): Order {
  const order = getDb().orders.find((o) => o.id === id)
  if (!order) throw new EngineError(404, 'ORDER_NOT_FOUND', 'Pedido não encontrado')
  if (order.userId !== userId) throw new EngineError(403, 'FORBIDDEN', 'Você não tem acesso a este pedido')
  return toOrder(order)
}

export function listOrders(userId: string): Order[] {
  return getDb()
    .orders.filter((o) => o.userId === userId)
    .map(toOrder)
    .reverse()
}

export function pendingOrderIds(): string[] {
  return getDb()
    .orders.filter((o) => o.status === 'pending')
    .map((o) => o.id)
}

/** Liquidação: pending -> confirmed | declined (estados terminais). Idempotente. */
export function settleOrder(orderId: string, outcome: 'confirmed' | 'declined', reason?: string): Order | null {
  const db = getDb()
  const order = db.orders.find((o) => o.id === orderId)
  if (!order || order.status !== 'pending') return order ? toOrder(order) : null
  order.status = outcome
  order.version += 1
  order.updatedAt = isoNow()
  if (outcome === 'declined') {
    order.declineReason = reason ?? 'Pagamento recusado pela carteira'
    for (const i of order.receipt.items) {
      const edition = getNft(i.nftId).editions.find((e) => e.id === i.editionId)!
      mutateNft(i.nftId, { editions: { [i.editionId]: edition.available + i.quantity } })
    }
  } else {
    const cart = cartOf(order.userId)
    for (const i of order.receipt.items) {
      const line = cart.items.find((c) => c.nftId === i.nftId && c.editionId === i.editionId)
      if (line) line.quantity -= i.quantity
    }
    cart.items = cart.items.filter((c) => c.quantity > 0)
    if (!cart.items.length) cart.couponCode = null
  }
  commit()
  emit({
    name: 'order.updated',
    payload: {
      eventId: nextEventId(),
      type: 'order.updated',
      userId: order.userId,
      resource: { type: 'order', id: order.id },
      version: order.version,
      occurredAt: order.updatedAt,
      data: { orderId: order.id, status: order.status, declineReason: order.declineReason },
    },
  })
  commit()
  return toOrder(order)
}

// ---------- Perfil ----------
function userById(userId: string): DbUser {
  const user = getDb().users.find((u) => u.id === userId)
  if (!user) throw new EngineError(401, 'SESSION_INVALID', 'Sessão inválida. Entre novamente.')
  return user
}

export function getProfile(userId: string): User {
  return publicUser(userById(userId))
}

export function updateProfile(userId: string, patch: UpdateProfileInput): User {
  const db = getDb()
  const user = userById(userId)
  if (patch.email !== undefined) {
    const email = patch.email.toLowerCase()
    if (db.users.some((u) => u.id !== userId && u.email === email)) {
      throw new EngineError(409, 'EMAIL_TAKEN', 'Este e-mail já está cadastrado', {
        fields: { email: 'Este e-mail já está cadastrado' },
      })
    }
    user.email = email
  }
  if (patch.username !== undefined) {
    if (db.users.some((u) => u.id !== userId && u.username === patch.username)) {
      throw new EngineError(409, 'USERNAME_TAKEN', 'Nome de usuário indisponível', {
        fields: { username: 'Nome de usuário indisponível' },
      })
    }
    user.username = patch.username
  }
  if (patch.name !== undefined) user.name = patch.name
  if (patch.displayName !== undefined) user.displayName = patch.displayName
  if (patch.ensName !== undefined) user.ensName = patch.ensName
  commit()
  return publicUser(user)
}

export function setAvatar(userId: string, dataUrl: string): User {
  const match = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
  const mime = match?.[1]
  if (!match || !mime || !(AVATAR_MIME_TYPES as readonly string[]).includes(mime)) {
    throw new EngineError(422, 'VALIDATION_ERROR', 'Formato de imagem inválido', {
      fields: { avatar: 'Use uma imagem PNG, JPEG ou WebP' },
    })
  }
  const bytes = Math.floor((match[2]!.length * 3) / 4)
  if (bytes > AVATAR_MAX_BYTES) {
    throw new EngineError(422, 'VALIDATION_ERROR', 'Imagem muito grande', {
      fields: { avatar: 'A imagem deve ter no máximo 512 KB' },
    })
  }
  const user = userById(userId)
  user.avatarUrl = dataUrl
  commit()
  return publicUser(user)
}

export function removeAvatar(userId: string): User {
  const user = userById(userId)
  user.avatarUrl = null
  commit()
  return publicUser(user)
}

export async function changePassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<void> {
  const user = userById(userId)
  if ((await hashPassword(user.salt, input.currentPassword)) !== user.passwordHash) {
    throw new EngineError(422, 'VALIDATION_ERROR', 'Senha atual incorreta', {
      fields: { currentPassword: 'Senha atual incorreta' },
    })
  }
  if (input.currentPassword === input.newPassword) {
    throw new EngineError(422, 'VALIDATION_ERROR', 'A nova senha deve ser diferente', {
      fields: { newPassword: 'A nova senha deve ser diferente da atual' },
    })
  }
  user.salt = randomHex(8)
  user.passwordHash = await hashPassword(user.salt, input.newPassword)
  commit()
}

// ---------- Carteiras ----------
export function listWallets(userId: string): Wallet[] {
  return structuredClone(getDb().wallets[userId] ?? [])
}

function assertWallet(userId: string, candidate: Pick<Wallet, 'address' | 'kind'>, selfId?: string) {
  const others = (getDb().wallets[userId] ?? []).filter((w) => w.id !== selfId)
  if (others.some((w) => w.address.toLowerCase() === candidate.address.toLowerCase())) {
    throw new EngineError(409, 'WALLET_EXISTS', 'Esta carteira já está cadastrada', {
      fields: { address: 'Esta carteira já está cadastrada' },
    })
  }
  if (others.some((w) => w.kind === candidate.kind)) {
    const label = candidate.kind === 'primary' ? 'principal' : 'secundária'
    throw new EngineError(409, 'WALLET_SLOT_TAKEN', `Você já tem uma carteira ${label}`, {
      fields: { kind: `Você já tem uma carteira ${label}` },
    })
  }
}

export function createWallet(userId: string, input: WalletInput & { network: Network }): Wallet {
  const db = getDb()
  assertWallet(userId, { address: input.address, kind: input.kind })
  db.seq.wallet += 1
  const wallet: Wallet = {
    id: `wallet_${String(db.seq.wallet).padStart(3, '0')}`,
    label: input.label,
    address: input.address,
    ensName: input.ensName ?? null,
    kind: input.kind,
    network: input.network,
    referralCode: input.referralCode ?? null,
  }
  ;(db.wallets[userId] ??= []).push(wallet)
  commit()
  return structuredClone(wallet)
}

export function updateWallet(userId: string, id: string, patch: UpdateWalletInput): Wallet {
  const wallet = (getDb().wallets[userId] ?? []).find((w) => w.id === id)
  if (!wallet) throw new EngineError(404, 'NOT_FOUND', 'Carteira não encontrada')
  assertWallet(userId, { address: patch.address ?? wallet.address, kind: patch.kind ?? wallet.kind }, id)
  if (patch.label !== undefined) wallet.label = patch.label
  if (patch.address !== undefined) wallet.address = patch.address
  if (patch.ensName !== undefined) wallet.ensName = patch.ensName
  if (patch.kind !== undefined) wallet.kind = patch.kind
  if (patch.network !== undefined) wallet.network = patch.network
  if (patch.referralCode !== undefined) wallet.referralCode = patch.referralCode
  commit()
  return structuredClone(wallet)
}
