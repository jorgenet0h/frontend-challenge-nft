import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getQuote, removeCartItem, removeCoupon, setCoupon, updateCartItem } from '@/api/endpoints'
import { isApiError } from '@/api/errors'
import { useCurrentUser } from '@/api/session-store'
import { useToast } from '@/components/ui/toast'
import type { Cart } from '@/domain/schemas'
import { guestCart } from '@/lib/guest-cart'
import { queryKeys } from '@/lib/query-keys'
import { CART_NETWORK } from './use-cart-quote'

const messageOf = (e: unknown, fallback: string) => (isApiError(e) ? e.message : fallback)

interface LineRef {
  nftId: string
  editionId: string
  name: string
}

/**
 * Mutações do carrinho (quantidade, remoção, cupom). Visitante grava em `guestCart`; autenticado
 * chama a API e atualiza `['cart', userId]`. Todas invalidam a cotação e anunciam o resultado.
 */
export function useCartActions(announce: (message: string) => void) {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  function refresh(cart: Cart | null) {
    if (cart && user) queryClient.setQueryData(queryKeys.cart(user.id), cart)
    void queryClient.invalidateQueries({ queryKey: ['quote'] })
  }
  const fail = (e: unknown, fallback: string) => toast({ title: messageOf(e, fallback), variant: 'error' })

  const setQuantity = useMutation({
    mutationFn: async (v: LineRef & { quantity: number }) => {
      if (!user) {
        guestCart.update(v.nftId, v.editionId, v.quantity)
        return null
      }
      return updateCartItem(v.nftId, v.editionId, v.quantity)
    },
    onSuccess: (cart, v) => {
      refresh(cart)
      announce(`Quantidade de ${v.name} atualizada para ${v.quantity}.`)
    },
    onError: (e) => fail(e, 'Não foi possível alterar a quantidade.'),
  })

  const remove = useMutation({
    mutationFn: async (v: LineRef) => {
      if (!user) {
        guestCart.remove(v.nftId, v.editionId)
        return null
      }
      return removeCartItem(v.nftId, v.editionId)
    },
    onSuccess: (cart, v) => {
      refresh(cart)
      announce(`${v.name} removido do carrinho.`)
    },
    onError: (e) => fail(e, 'Não foi possível remover o item.'),
  })

  const applyCoupon = useMutation({
    mutationFn: async (code: string) => {
      const trimmed = code.trim()
      if (!trimmed) throw new Error('Informe o cupom')
      if (!user) {
        // O cupom do visitante só existe no cliente: a API valida pela própria cotação.
        const quote = await getQuote({ items: guestCart.getItems(), couponCode: trimmed, network: CART_NETWORK })
        guestCart.setCoupon(quote.couponCode)
        return null
      }
      return setCoupon(trimmed)
    },
    onSuccess: (cart) => {
      refresh(cart)
      announce('Cupom aplicado.')
    },
  })

  const dropCoupon = useMutation({
    mutationFn: async () => {
      if (!user) {
        guestCart.setCoupon(null)
        return null
      }
      return removeCoupon()
    },
    onSuccess: (cart) => {
      refresh(cart)
      announce('Cupom removido.')
    },
    onError: (e) => fail(e, 'Não foi possível remover o cupom.'),
  })

  return {
    setQuantity,
    remove,
    applyCoupon,
    dropCoupon,
    /** Bloqueia novos cliques enquanto qualquer mutação do carrinho está em andamento. */
    busy: setQuantity.isPending || remove.isPending || applyCoupon.isPending || dropCoupon.isPending,
  }
}
