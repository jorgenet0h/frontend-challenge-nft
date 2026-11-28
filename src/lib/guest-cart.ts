// Carrinho de visitante: vive só no cliente (localStorage) e é mesclado à conta ao autenticar
// (POST /cart/merge). Não contém respostas fictícias: apenas as escolhas do visitante.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { cartItemSchema, type CartItem } from '@/domain/schemas'

const STORAGE_KEY = 'kurio.guestcart'
const EMPTY: CartItem[] = []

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
const listeners = new Set<() => void>()

function notify() {
  for (const l of [...listeners]) l()
}

function set(next: CartItem[]) {
  items = next.length ? next : EMPTY
  try {
    if (items.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* storage indisponível: mantém em memória */
  }
  notify()
}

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
  clear: () => set([]),
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** Recarrega do localStorage (testes). */
  reload() {
    items = load()
    notify()
  },
}

export function useGuestCartItems(): CartItem[] {
  return useSyncExternalStore(guestCart.subscribe, guestCart.getItems, guestCart.getItems)
}
