// Fluxo real do socket.io-client contra o mock (MSW + @mswjs/socket.io-binding).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectRealtime, type RealtimeConnection } from './socket'
import { loginAs, ANA, BRUNO } from '@/test/helpers'
import { sessionStore } from '@/api/session-store'
import { connectionCount, emitRaw, dropSocket } from '@/mocks/socket'
import { mutateNft, settleOrder } from '@/mocks/engine'
import { setAutoSettle } from '@/mocks/runtime'
import { buildOrderInput } from '@/test/helpers'
import { createOrder } from '@/api/endpoints'
import type { NftUpdatedEvent, OrderUpdatedEvent } from '@/domain/schemas'

let live: RealtimeConnection[] = []

async function connect(overrides: Partial<Parameters<typeof connectRealtime>[0]> = {}) {
  const { token, user } = sessionStore.getState()
  const nft: NftUpdatedEvent[] = []
  const orders: OrderUpdatedEvent[] = []
  const reconnects = vi.fn()
  const conn = connectRealtime({
    token: token!,
    userId: user!.id,
    onNftUpdated: (e) => nft.push(e),
    onOrderUpdated: (e) => orders.push(e),
    onReconnect: reconnects,
    reconnectionDelay: 50,
    reconnectionDelayMax: 100,
    ...overrides,
  })
  live.push(conn)
  await conn.ready
  await vi.waitFor(() => expect(connectionCount()).toBeGreaterThan(0), { timeout: 3000 })
  return { conn, nft, orders, reconnects }
}

afterEach(() => {
  for (const c of live) c.disconnect()
  live = []
})

describe('realtime (socket.io-client contra o mock)', () => {
  it('entrega nft.updated gerado pela porta única de mutação', async () => {
    await loginAs(ANA)
    const { nft } = await connect()
    mutateNft('nft-001', { priceEth: '1.30' })
    await vi.waitFor(() => expect(nft).toHaveLength(1), { timeout: 3000 })
    expect(nft[0]).toMatchObject({ type: 'nft.updated', resource: { id: 'nft-001' }, data: { priceEth: '1.30' } })
    expect(nft[0]!.version).toBeGreaterThan(1)
  })

  it('descarta evento duplicado e evento antigo; aplica o mais novo', async () => {
    await loginAs(ANA)
    const { nft } = await connect()
    mutateNft('nft-002', { priceEth: '1.70' })
    await vi.waitFor(() => expect(nft).toHaveLength(1), { timeout: 3000 })
    const first = nft[0]!

    emitRaw('nft.updated', first) // duplicado (mesmo eventId)
    emitRaw('nft.updated', { ...first, eventId: 'evt-antigo', version: first.version - 1 }) // antigo
    emitRaw('nft.updated', { ...first, eventId: 'evt-novo', version: first.version + 5, data: { ...first.data, priceEth: '2.00' } })
    emitRaw('nft.updated', { lixo: true }) // payload inválido é ignorado
    await vi.waitFor(() => expect(nft).toHaveLength(2), { timeout: 3000 })
    await new Promise((r) => setTimeout(r, 100))
    expect(nft).toHaveLength(2)
    expect(nft[1]!.data.priceEth).toBe('2.00')
  })

  it('EventGate.observe com versão do REST faz descartar evento anterior', async () => {
    await loginAs(ANA)
    const { conn, nft } = await connect()
    conn.gate.observe('nft', 'nft-003', 50)
    mutateNft('nft-003', { priceEth: '1.11' }) // versão 2 < 50
    emitRaw('nft.updated', { lixo: 1 })
    await new Promise((r) => setTimeout(r, 150))
    expect(nft).toHaveLength(0)
  })

  it('order.updated chega só ao dono', async () => {
    setAutoSettle(false)
    await loginAs(ANA)
    const ana = await connect()
    const anaSession = sessionStore.getState()

    sessionStore.clear()
    await loginAs(BRUNO)
    const bruno = await connect()

    sessionStore.setSession(anaSession.token!, anaSession.user!)
    const order = await createOrder(await buildOrderInput(), 'k-rt')
    settleOrder(order.id, 'confirmed')
    await vi.waitFor(() => expect(ana.orders).toHaveLength(1), { timeout: 3000 })
    expect(ana.orders[0]).toMatchObject({ userId: 'user_ana', data: { orderId: order.id, status: 'confirmed' } })
    await new Promise((r) => setTimeout(r, 100))
    expect(bruno.orders).toHaveLength(0)

    // Mesmo se o servidor entregar um evento de outro usuário, o cliente ignora.
    emitRaw('order.updated', { ...ana.orders[0]!, eventId: 'evt-x', version: 99, userId: 'user_bruno' })
    await new Promise((r) => setTimeout(r, 100))
    expect(ana.orders).toHaveLength(1)
  })

  it('reconecta após queda e chama onReconnect; eventos voltam a chegar', async () => {
    await loginAs(ANA)
    const { nft, reconnects } = await connect()
    expect(dropSocket()).toBeGreaterThan(0)
    await vi.waitFor(() => expect(reconnects).toHaveBeenCalledTimes(1), { timeout: 5000 })
    await vi.waitFor(() => expect(connectionCount()).toBeGreaterThan(0), { timeout: 3000 })
    mutateNft('nft-004', { priceEth: '1.31' })
    await vi.waitFor(() => expect(nft).toHaveLength(1), { timeout: 3000 })
  })

  it('disconnect libera tudo: nada mais é entregue e o mock vê a conexão fechada', async () => {
    await loginAs(ANA)
    const { conn, nft } = await connect()
    conn.disconnect()
    await vi.waitFor(() => expect(connectionCount()).toBe(0), { timeout: 3000 })
    mutateNft('nft-001', { priceEth: '1.40' })
    await new Promise((r) => setTimeout(r, 100))
    expect(nft).toHaveLength(0)
  })

  it('disconnect antes do import dinâmico terminar não deixa conexão aberta', async () => {
    await loginAs(ANA)
    const { token, user } = sessionStore.getState()
    const conn = connectRealtime({ token: token!, userId: user!.id })
    conn.disconnect()
    await conn.ready
    await new Promise((r) => setTimeout(r, 100))
    expect(connectionCount()).toBe(0)
  })
})
