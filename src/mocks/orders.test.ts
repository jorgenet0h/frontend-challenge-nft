import { describe, expect, it } from 'vitest'
import {
  addCartItem,
  addFavorite,
  createOrder,
  getCart,
  getFavorites,
  getNft,
  getOrder,
  getQuote,
  getWallets,
  listOrders,
} from '@/api/endpoints'
import { ApiError } from '@/api/errors'
import { sessionStore } from '@/api/session-store'
import { ANA, BRUNO, ITEMS, buildOrderInput, loginAs, placeOrder } from '@/test/helpers'
import { setAutoSettle } from '@/mocks/runtime'
import { mutateNft, settleOrder, onEngineEvent, type EngineEvent } from '@/mocks/engine'
import { mockControl } from '@/mocks/control'

async function apiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError)
    return e as ApiError
  }
  throw new Error('esperava falha')
}

describe('pedidos', () => {
  it('idempotência: mesma chave e mesmo conteúdo devolvem o mesmo pedido, sem duplicar estoque', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    const before = (await getNft('nft-001')).editions.find((e) => e.id === 'ed-1-10')!.available
    const input = await buildOrderInput()
    const a = await createOrder(input, 'key-1')
    const b = await createOrder(input, 'key-1')
    expect(b.id).toBe(a.id)
    expect(a.status).toBe('pending')
    expect((await listOrders()).orders).toHaveLength(1)
    const after = (await getNft('nft-001')).editions.find((e) => e.id === 'ed-1-10')!.available
    expect(after).toBe(before - 2)
  })

  it('idempotência: mesma chave com conteúdo diferente responde 409 IDEMPOTENCY_CONFLICT', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    await placeOrder('key-2')
    const other = [{ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 3 }]
    expect(await apiError(placeOrder('key-2', { items: other }))).toMatchObject({
      code: 'IDEMPOTENCY_CONFLICT',
      status: 409,
    })
  })

  it('exige Idempotency-Key e carteira', async () => {
    await loginAs(ANA)
    const input = await buildOrderInput()
    expect((await apiError(createOrder(input, ''))).code).toBe('IDEMPOTENCY_KEY_REQUIRED')
    expect((await apiError(createOrder({ ...input, walletId: 'inexistente' }, 'k'))).code).toBe('WALLET_REQUIRED')
  })

  it('revalida: preço mudou -> QUOTE_CHANGED com a nova cotação em details', async () => {
    await loginAs(ANA)
    const input = await buildOrderInput()
    mutateNft('nft-001', { priceEth: '1.25' })
    const e = await apiError(createOrder(input, 'k-price'))
    expect(e).toMatchObject({ code: 'QUOTE_CHANGED', status: 409 })
    const fresh = await getQuote({ items: ITEMS, network: 'ethereum' })
    expect((e.details as { quote: { quoteId: string } }).quote.quoteId).toBe(fresh.quoteId)
    // com a cotação nova o pedido passa
    const ok = await createOrder({ ...input, quoteId: fresh.quoteId }, 'k-price-2')
    expect(ok.receipt.items[0]!.unitPriceEth).toBe('1.25')
  })

  it('revalida: edição esgotada -> AVAILABILITY_CONFLICT', async () => {
    await loginAs(ANA)
    const input = await buildOrderInput()
    mutateNft('nft-002', { editions: { 'ed-1-50': 0 } })
    const e = await apiError(createOrder(input, 'k-stock'))
    expect(e).toMatchObject({ code: 'AVAILABILITY_CONFLICT', status: 409 })
    expect((e.details as { quote: { valid: boolean } }).quote.valid).toBe(false)
  })

  it('liquida pending -> confirmed, emite order.updated, limpa só o comprado do carrinho e congela o recibo', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    await addCartItem({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 5 })
    const events: EngineEvent[] = []
    const off = onEngineEvent((e) => events.push(e))
    const order = await placeOrder('k-ok')
    const receiptBefore = structuredClone(order.receipt)
    mutateNft('nft-001', { priceEth: '9.99' }) // alteração posterior no catálogo
    settleOrder(order.id, 'confirmed')
    off()
    const confirmed = await getOrder(order.id)
    expect(confirmed.status).toBe('confirmed')
    expect(confirmed.receipt).toEqual(receiptBefore)
    expect((await getCart()).items).toEqual([{ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 3 }])
    expect(events.some((e) => e.name === 'order.updated' && e.payload.data.status === 'confirmed')).toBe(true)
    // terminal: não muda de novo
    settleOrder(order.id, 'declined')
    expect((await getOrder(order.id)).status).toBe('confirmed')
  })

  it('recusa devolve o estoque reservado', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    const before = (await getNft('nft-001')).editions.find((e) => e.id === 'ed-1-10')!.available
    const order = await placeOrder('k-decl')
    settleOrder(order.id, 'declined', 'Recusado')
    const declined = await getOrder(order.id)
    expect(declined).toMatchObject({ status: 'declined', declineReason: 'Recusado' })
    expect((await getNft('nft-001')).editions.find((e) => e.id === 'ed-1-10')!.available).toBe(before)
  })

  it('liquidação automática confirma o pedido pendente', async () => {
    await loginAs(ANA)
    const order = await placeOrder('k-auto')
    expect(order.status).toBe('pending')
    await new Promise((r) => setTimeout(r, 30))
    expect((await getOrder(order.id)).status).toBe('confirmed')
  })
})

describe('isolamento entre usuários', () => {
  it('favoritos, carrinho, carteiras e pedidos são por usuário', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    await addCartItem({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 1 })
    await addFavorite('nft-010')
    const order = await placeOrder('k-iso')
    const anaToken = sessionStore.getToken()

    sessionStore.clear()
    await loginAs(BRUNO)
    expect((await getFavorites()).nftIds).toEqual([])
    expect((await getCart()).items).toEqual([])
    expect((await getWallets()).wallets).toEqual([])
    expect((await listOrders()).orders).toEqual([])
    expect(await apiError(getOrder(order.id))).toMatchObject({ code: 'FORBIDDEN', status: 403 })

    // sem carteira, bruno não consegue comprar
    const input = await buildOrderInput({ walletId: 'wallet_ana_1' })
    expect((await apiError(createOrder(input, 'k-bruno'))).code).toBe('WALLET_REQUIRED')

    sessionStore.setSession(anaToken!, sessionStore.getState().user!)
    expect((await listOrders()).orders).toHaveLength(1)
  })
})

describe('cenários', () => {
  it('empty: catálogo vazio', async () => {
    await mockControl.reset('empty')
    const { listNfts } = await import('@/api/endpoints')
    const r = await listNfts({})
    expect(r.total).toBe(0)
    expect(r.items).toEqual([])
    expect(r.totalPages).toBe(1)
  })

  it('offline: falha de rede normalizada', async () => {
    await mockControl.reset('offline')
    const { listNfts } = await import('@/api/endpoints')
    expect(await apiError(listNfts({}))).toMatchObject({ code: 'NETWORK_ERROR', status: null })
  })

  it('server-error: 500 fora da autenticação', async () => {
    await mockControl.reset('server-error')
    const { listNfts } = await import('@/api/endpoints')
    expect(await apiError(listNfts({}))).toMatchObject({ code: 'SERVER_ERROR', status: 500 })
    await loginAs(ANA) // autenticação continua funcionando
  })

  it('flaky: 1ª falha com 503 e a seguinte passa', async () => {
    await mockControl.reset('flaky')
    const { listNfts } = await import('@/api/endpoints')
    expect(await apiError(listNfts({}))).toMatchObject({ code: 'TRANSIENT_ERROR', status: 503 })
    expect((await listNfts({})).total).toBe(48)
  })

  it('session-expired: a primeira requisição autenticada expira; novo login funciona', async () => {
    await mockControl.reset('session-expired')
    await loginAs(ANA)
    expect((await apiError(getFavorites())).code).toBe('SESSION_EXPIRED')
    expect(sessionStore.getState().status).toBe('expired')
    await loginAs(ANA)
    expect((await getFavorites()).nftIds).toHaveLength(2)
  })

  it('register-conflict: cadastro sempre conflita', async () => {
    await mockControl.reset('register-conflict')
    const { register } = await import('@/api/endpoints')
    const e = await apiError(register({ name: 'Nova Pessoa', email: 'nova@example.com', password: 'Senha@789' }))
    expect(e).toMatchObject({ code: 'EMAIL_TAKEN', status: 409 })
    expect(e.fields?.email).toBeTruthy()
  })

  it('price-changed-on-checkout: o 1º pedido recebe QUOTE_CHANGED e o 2º passa', async () => {
    await mockControl.reset('price-changed-on-checkout')
    setAutoSettle(false)
    await loginAs(ANA)
    const input = await buildOrderInput()
    expect((await apiError(createOrder(input, 'k1'))).code).toBe('QUOTE_CHANGED')
    const fresh = await getQuote({ items: ITEMS, network: 'ethereum' })
    expect((await createOrder({ ...input, quoteId: fresh.quoteId }, 'k2')).status).toBe('pending')
  })

  it('sold-out-on-checkout: AVAILABILITY_CONFLICT', async () => {
    await mockControl.reset('sold-out-on-checkout')
    await loginAs(ANA)
    const input = await buildOrderInput()
    expect((await apiError(createOrder(input, 'k1'))).code).toBe('AVAILABILITY_CONFLICT')
  })

  it('order-timeout: a resposta não chega, mas o retry com a mesma chave recupera o mesmo pedido', async () => {
    await mockControl.reset('order-timeout')
    setAutoSettle(false)
    await loginAs(ANA)
    const input = await buildOrderInput()
    const { http } = await import('@/api/client')
    const controller = new AbortController()
    const first = createOrder(input, 'k-timeout', { signal: controller.signal })
    setTimeout(() => controller.abort(), 150)
    await expect(first).rejects.toBeDefined()
    const retry = await createOrder(input, 'k-timeout')
    const orders = (await listOrders()).orders
    expect(orders).toHaveLength(1)
    expect(retry.id).toBe(orders[0]!.id)
    void http
  })

  it('payment-declined: a liquidação resulta em recusa', async () => {
    await mockControl.reset('payment-declined')
    await loginAs(ANA)
    const order = await placeOrder('k-declined')
    await new Promise((r) => setTimeout(r, 30))
    expect((await getOrder(order.id)).status).toBe('declined')
  })

  it('failNext: falha programada de uma requisição', async () => {
    const { listNfts } = await import('@/api/endpoints')
    mockControl.failNext(500, { match: '/nfts' })
    expect(await apiError(listNfts({}))).toMatchObject({ status: 500 })
    expect((await listNfts({})).total).toBe(48)
    mockControl.failNext('network')
    expect((await apiError(listNfts({}))).code).toBe('NETWORK_ERROR')
  })

  it('reset restaura integralmente o cenário', async () => {
    await loginAs(ANA)
    await addFavorite('nft-020')
    mutateNft('nft-001', { priceEth: '5.55' })
    await mockControl.reset('default')
    sessionStore.clear()
    await loginAs(ANA)
    expect((await getFavorites()).nftIds).toEqual(['nft-001', 'nft-003'])
    expect((await getNft('nft-001')).priceEth).toBe('1.19')
  })
})
