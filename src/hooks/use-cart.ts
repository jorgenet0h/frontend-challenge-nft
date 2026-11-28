// Hooks base do carrinho (a fatia 5 estende): visitante lê o carrinho local; autenticado, a API via Query.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCurrentUser } from '@/api/session-store'
import { addCartItem, getCart } from '@/api/endpoints'
import type { CartItem } from '@/domain/schemas'
import { guestCart, useGuestCartItems, useGuestCoupon } from '@/lib/guest-cart'
import { queryKeys } from '@/lib/query-keys'

export function useCart() {
  const user = useCurrentUser()
  const guestItems = useGuestCartItems()
  const guestCoupon = useGuestCoupon()
  const query = useQuery({
    queryKey: queryKeys.cart(user?.id ?? 'guest'),
    queryFn: ({ signal }) => getCart({ signal }),
    enabled: Boolean(user),
  })
  const items = user ? (query.data?.items ?? []) : guestItems
  return {
    isGuest: !user,
    items,
    couponCode: user ? (query.data?.couponCode ?? null) : guestCoupon,
    /** Total de unidades (soma das quantidades). */
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    isPending: user ? query.isPending : false,
    query,
  }
}

export function useCartCount(): number {
  return useCart().count
}

export function useAddToCart() {
  const user = useCurrentUser()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (item: CartItem) => {
      if (!user) {
        guestCart.add(item)
        return null
      }
      return addCartItem(item)
    },
    onSuccess: (cart) => {
      if (cart && user) queryClient.setQueryData(queryKeys.cart(user.id), cart)
    },
  })
}
