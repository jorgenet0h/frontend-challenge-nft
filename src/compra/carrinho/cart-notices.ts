// Avisos do carrinho (preço/disponibilidade mudaram). Ponto de extensão da fatia de tempo real:
// o handler de `nft.updated` chama `pushCartNotice(...)`; por ora a detecção vem da diferença entre cotações.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { Quote } from '@/domain/schemas'

export interface CartNotice {
  id: number
  message: string
}

let notices: CartNotice[] = []
let nextId = 1
const listeners = new Set<() => void>()
const notify = () => {
  for (const l of [...listeners]) l()
}

export const cartNotices = {
  getAll: () => notices,
  push(message: string) {
    if (notices.some((n) => n.message === message)) return
    notices = [...notices.slice(-2), { id: nextId++, message }]
    notify()
  },
  dismiss(id: number) {
    notices = notices.filter((n) => n.id !== id)
    notify()
  },
  clear() {
    if (!notices.length) return
    notices = []
    notify()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

export const pushCartNotice = (message: string) => cartNotices.push(message)

export function useCartNotices(): CartNotice[] {
  return useSyncExternalStore(cartNotices.subscribe, cartNotices.getAll, cartNotices.getAll)
}

/** Mensagens para as diferenças entre duas cotações dos MESMOS itens (mudança de quantidade/itens não gera aviso). */
export function describeQuoteChange(prev: Quote, next: Quote): string[] {
  const out: string[] = []
  for (const item of next.items) {
    const before = prev.items.find((i) => i.nftId === item.nftId && i.editionId === item.editionId)
    if (!before) continue
    if (before.unitPriceEth !== item.unitPriceEth) {
      out.push(`O preço de ${item.name} mudou de ${before.unitPriceEth} para ${item.unitPriceEth} ETH. O resumo foi atualizado.`)
    }
    if (!before.issue && item.issue) {
      out.push(`${item.name} (${item.editionLabel}) ficou indisponível. Ajuste ou remova o item para finalizar.`)
    } else if (before.issue && !item.issue) {
      out.push(`${item.name} (${item.editionLabel}) voltou a ficar disponível.`)
    }
  }
  return out
}

/** Observa a cotação e publica avisos quando preço/disponibilidade mudam entre cotações consecutivas. */
export function useCartChangeNotice(quote: Quote | undefined, isPlaceholder = false) {
  const previous = useRef<Quote | undefined>(undefined)
  useEffect(() => {
    if (!quote || isPlaceholder) return
    const before = previous.current
    previous.current = quote
    if (before && before.quoteId !== quote.quoteId) {
      for (const message of describeQuoteChange(before, quote)) cartNotices.push(message)
    }
  }, [quote, isPlaceholder])
  useEffect(() => () => cartNotices.clear(), [])
  return useCartNotices()
}
