import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { getCart } from '@/api/endpoints'
import { sessionStore } from '@/api/session-store'
import { guestCart } from '@/lib/guest-cart'
import { queryKeys } from '@/lib/query-keys'
import { expireSessions } from '@/mocks/engine'
import { ANA, BRUNO, loginAs } from '@/test/helpers'
import { signIn, signOut } from './auth-actions'
import { attachSessionSync, registerRealtimeConnection } from './session-effects'

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

describe('limpeza de sessão', () => {
  it('logout remove o cache privado, mantém o público e desconecta o realtime', async () => {
    const qc = newClient()
    const detach = attachSessionSync(qc)
    const { user } = await loginAs(ANA)
    qc.setQueryData(queryKeys.cart(user.id), { items: [], couponCode: null })
    qc.setQueryData(queryKeys.favorites(user.id), { nftIds: ['nft-001'] })
    qc.setQueryData(queryKeys.wallets(user.id), { wallets: [] })
    qc.setQueryData(queryKeys.nfts.detail('nft-001'), { id: 'nft-001' })
    const disconnect = vi.fn()
    registerRealtimeConnection({ disconnect })

    await signOut()

    expect(qc.getQueryData(queryKeys.cart(user.id))).toBeUndefined()
    expect(qc.getQueryData(queryKeys.favorites(user.id))).toBeUndefined()
    expect(qc.getQueryData(queryKeys.wallets(user.id))).toBeUndefined()
    expect(qc.getQueryData(queryKeys.nfts.detail('nft-001'))).toEqual({ id: 'nft-001' })
    expect(disconnect).toHaveBeenCalledTimes(1)
    expect(sessionStore.getState().status).toBe('anonymous')
    detach()
  })

  it('troca de usuário limpa o cache do anterior', async () => {
    const qc = newClient()
    const detach = attachSessionSync(qc)
    const ana = await loginAs(ANA)
    qc.setQueryData(queryKeys.cart(ana.user.id), { items: [], couponCode: null })
    const disconnect = vi.fn()
    registerRealtimeConnection({ disconnect })

    await loginAs(BRUNO)

    expect(qc.getQueryData(queryKeys.cart(ana.user.id))).toBeUndefined()
    expect(disconnect).toHaveBeenCalledTimes(1)
    detach()
  })

  it('atualizar o perfil (mesmo token e usuário) não limpa nada', async () => {
    const qc = newClient()
    const detach = attachSessionSync(qc)
    const { user } = await loginAs(ANA)
    qc.setQueryData(queryKeys.cart(user.id), { items: [], couponCode: null })
    sessionStore.updateUser({ ...user, displayName: 'Outro' })
    expect(qc.getQueryData(queryKeys.cart(user.id))).toBeDefined()
    detach()
  })

  it('expiração (SESSION_EXPIRED do interceptor) limpa o cache e marca a sessão como expirada', async () => {
    const qc = newClient()
    const detach = attachSessionSync(qc)
    const { user } = await loginAs(ANA)
    qc.setQueryData(queryKeys.cart(user.id), { items: [], couponCode: null })
    expireSessions()
    await expect(getCart()).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    expect(sessionStore.getState()).toMatchObject({ status: 'expired', reason: 'SESSION_EXPIRED' })
    expect(qc.getQueryData(queryKeys.cart(user.id))).toBeUndefined()
    detach()
  })
})

describe('carrinho de visitante', () => {
  it('é mesclado à conta ao autenticar e o carrinho local é esvaziado', async () => {
    const qc = newClient()
    guestCart.add({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 })
    guestCart.add({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 1 })
    expect(guestCart.getItems()).toEqual([{ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 3 }])

    const user = await signIn(qc, ANA)

    expect(guestCart.getItems()).toEqual([])
    expect(localStorage.getItem('kurio.guestcart')).toBeNull()
    const server = await getCart()
    expect(server.items).toContainEqual(expect.objectContaining({ nftId: 'nft-001', editionId: 'ed-1-10' }))
    expect(qc.getQueryData(queryKeys.cart(user.id))).toEqual(server)
  })
})
