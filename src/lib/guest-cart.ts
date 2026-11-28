// Carrinho de visitante: vive só no cliente (localStorage) e é mesclado à conta ao autenticar
// (POST /cart/merge). Não contém respostas fictícias: apenas as escolhas do visitante.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { cartItemSchema, type CartItem } from '@/domain/schemas'

const STORAGE_KEY = 'kurio.guestcart'
const COUPON_KEY = 'kurio.guestcoupon'
const EMPTY: CartItem[] = []

function loadCoupon(): string | null {
  try {
    return localStorage.getItem(COUPON_KEY)
  } catch {
    return null
  }
}

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = z.array(cartItemSchema).safeParse(JSON.parse(raw))
    return parsed.success && parsed.data.length ? parsed.data : EMPTY
  } catch {
    return EMPTY
  }
}

let items: CartItem[] = load()
let coupon: string | null = loadCoupon()
const listeners = new Set<() => void>()

function notify() {
  for (const l of [...listeners]) l()
}

function persistCoupon() {
  try {
    if (coupon) localStorage.setItem(COUPON_KEY, coupon)
    else localStorage.removeItem(COUPON_KEY)
  } catch {
    /* storage indisponível: mantém em memória */
  }
}

function set(next: CartItem[]) {
  items = next.length ? next : EMPTY
  if (!items.length) coupon = null // sem itens não há cupom (mesma regra do servidor)
  try {
    if (items.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage indisponível: mantém em memória */
  }
  persistCoupon()
  notify()
}

const same = (a: CartItem, nftId: string, editionId: string) => a.nftId === nftId && a.editionId === editionId

export const guestCart = {
  getItems: (): CartItem[] => items,
  /** Soma a quantidade se o par nft+edição já existir. */
  add(item: CartItem) {
    const found = items.some((i) => i.nftId === item.nftId && i.editionId === item.editionId)
    set(
      found
        ? items.map((i) =>
            i.nftId === item.nftId && i.editionId === item.editionId ? { ...i, quantity: i.quantity + item.quantity } : i,
          )
        : [...items, item],
    )
  },
  /** Define a quantidade do par nft+edição (a validação de limite é da cotação/UI). */
  update(nftId: string, editionId: string, quantity: number) {
    set(items.map((i) => (same(i, nftId, editionId) ? { ...i, quantity } : i)))
  },
  remove(nftId: string, editionId: string) {
    set(items.filter((i) => !same(i, nftId, editionId)))
  },
  getCoupon: (): string | null => coupon,
  /** O cupom do visitante fica no cliente e segue no corpo da cotação. */
  setCoupon(code: string | null) {
    coupon = items.length ? code : null
    persistCoupon()
    notify()
  },
  clear: () => set([]),
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** Recarrega do localStorage (testes). */
  reload() {
    items = load()
    coupon = loadCoupon()
    notify()
  },
}

export function useGuestCartItems(): CartItem[] {
  return useSyncExternalStore(guestCart.subscribe, guestCart.getItems, guestCart.getItems)
}

export function useGuestCoupon(): string | null {
  return useSyncExternalStore(guestCart.subscribe, guestCart.getCoupon, guestCart.getCoupon)
}
