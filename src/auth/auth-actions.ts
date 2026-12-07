import type { QueryClient } from '@tanstack/react-query'
import { login, logout, mergeCart, register, setCoupon } from '@/api/endpoints'
import { sessionStore } from '@/api/session-store'
import type { LoginInput, RegisterInput, Session } from '@/domain/schemas'
import { guestCart } from '@/lib/guest-cart'
import { queryKeys } from '@/lib/query-keys'

/** Mescla o carrinho de visitante à conta. Falha mantém os itens locais para a próxima tentativa. */
export async function mergeGuestCart(queryClient: QueryClient, userId: string) {
  const items = guestCart.getItems()
  if (items.length === 0) return
  try {
    let cart = await mergeCart(items)
    const coupon = guestCart.getCoupon()
    if (coupon && !cart.couponCode) {
      try {
        cart = await setCoupon(coupon)
      } catch {
        /* cupom já inválido ou expirado: segue sem ele */
      }
    }
    guestCart.clear()
    queryClient.setQueryData(queryKeys.cart(userId), cart)
    // O GET /cart disparado pelo login pode ter saído antes do merge e chegar depois: a invalidação cancela
    // essa resposta em voo e busca o carrinho já mesclado (achado pelo E2E: carrinho vazio após login).
    void queryClient.invalidateQueries({ queryKey: queryKeys.cart(userId) })
  } catch {
    /* mantém o carrinho local */
  }
}

async function complete(queryClient: QueryClient, session: Session) {
  sessionStore.setSession(session.token, session.user)
  await mergeGuestCart(queryClient, session.user.id)
  return session.user
}

export async function signIn(queryClient: QueryClient, input: LoginInput) {
  return complete(queryClient, await login(input))
}

export async function signUp(queryClient: QueryClient, input: RegisterInput) {
  return complete(queryClient, await register(input))
}

/** Logout: avisa a API (best effort) e limpa a sessão local, o que dispara a limpeza do cache. */
export async function signOut() {
  try {
    if (sessionStore.getToken()) await logout()
  } catch {
    /* sessão já inválida no servidor */
  } finally {
    sessionStore.clear('LOGOUT')
  }
}
