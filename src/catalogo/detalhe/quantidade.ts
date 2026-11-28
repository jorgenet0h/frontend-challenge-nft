import type { Edition, Nft } from '@/domain/schemas'

export const isEditionAvailable = (edition: Edition) => edition.available > 0

/** Edição inicial: a última com unidades (no Figma, 1/50 vem selecionada). */
export function defaultEdition(nft: Nft): Edition | undefined {
  return [...nft.editions].reverse().find(isEditionAvailable)
}

/** Quantidade máxima que ainda cabe: menor entre limite por pedido e disponibilidade, menos o que já está no carrinho. */
export function maxQuantity(nft: Pick<Nft, 'maxPerOrder'>, edition: Edition | undefined, inCart = 0): number {
  if (!edition) return 0
  return Math.max(0, Math.min(nft.maxPerOrder, edition.available) - inCart)
}

export function clampQuantity(quantity: number, max: number): number {
  return Math.min(Math.max(1, quantity), Math.max(1, max))
}
