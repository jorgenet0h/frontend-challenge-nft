// Cliente realtime. O socket.io-client é carregado por import() dinâmico dentro de
// connectRealtime: o build de navegador captura o WebSocket global ao ser avaliado,
// então só pode carregar depois de `await startMocks()`.
import {
  nftUpdatedEventSchema,
  orderUpdatedEventSchema,
  SOCKET_EVENTS,
  type NftUpdatedEvent,
  type OrderUpdatedEvent,
} from '@/domain/schemas'
import { EventGate } from './event-gate'

export interface RealtimeOptions {
  token: string
  userId: string
  gate?: EventGate
  url?: string
  onNftUpdated?: (event: NftUpdatedEvent) => void
  onOrderUpdated?: (event: OrderUpdatedEvent) => void
  /** Chamado a cada reconexão: reconcilie os recursos ativos via REST. */
  onReconnect?: () => void
  onConnectionChange?: (connected: boolean) => void
  reconnectionDelay?: number
  reconnectionDelayMax?: number
}

export interface RealtimeConnection {
  gate: EventGate
  /** Resolve quando o cliente foi criado (o import dinâmico terminou). */
  ready: Promise<void>
  /** Libera listeners e fecha o socket (seguro mesmo antes de `ready`). */
  disconnect: () => void
}

export function connectRealtime(options: RealtimeOptions): RealtimeConnection {
  const gate = options.gate ?? new EventGate()
  let closed = false
  let cleanup: (() => void) | null = null

  const ready = (async () => {
    const { io } = await import('socket.io-client')
    if (closed) return
    const socket = io(options.url ?? window.location.origin, {
      path: '/socket.io',
      transports: ['websocket'],
      auth: { token: options.token },
      reconnection: true,
      reconnectionDelay: options.reconnectionDelay ?? 500,
      reconnectionDelayMax: options.reconnectionDelayMax ?? 5000,
    })

    const onNft = (raw: unknown) => {
      const parsed = nftUpdatedEventSchema.safeParse(raw)
      if (!parsed.success || !gate.accept(parsed.data)) return
      options.onNftUpdated?.(parsed.data)
    }
    const onOrder = (raw: unknown) => {
      const parsed = orderUpdatedEventSchema.safeParse(raw)
      if (!parsed.success) return
      if (parsed.data.userId !== options.userId) return // evento de outro usuário
      if (!gate.accept(parsed.data)) return
      options.onOrderUpdated?.(parsed.data)
    }
    const onConnect = () => options.onConnectionChange?.(true)
    const onDisconnect = () => options.onConnectionChange?.(false)
    const onReconnect = () => options.onReconnect?.()

    socket.on(SOCKET_EVENTS.nftUpdated, onNft)
    socket.on(SOCKET_EVENTS.orderUpdated, onOrder)
    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.io.on('reconnect', onReconnect)

    cleanup = () => {
      socket.off(SOCKET_EVENTS.nftUpdated, onNft)
      socket.off(SOCKET_EVENTS.orderUpdated, onOrder)
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.io.off('reconnect', onReconnect)
      socket.disconnect()
    }
  })()

  return {
    gate,
    ready,
    disconnect() {
      closed = true
      cleanup?.()
      cleanup = null
    },
  }
}
