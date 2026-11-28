// Socket.IO simulado com MSW + @mswjs/socket.io-binding.
// Limitações: só o namespace "/", sem rooms; o binding não envia pings do Engine.IO v4
// (enviamos '2' a cada ~20 s) e o `auth` do CONNECT chega no pacote bruto '40{...}'.
import { ws } from 'msw'
import { toSocketIo } from '@mswjs/socket.io-binding'
import { onEngineEvent, userIdForToken } from './engine'

const PING_INTERVAL_MS = 20_000

interface MockConnection {
  emit: (event: string, payload: unknown) => void
  close: () => void
  userId: string | null
}

const connections = new Set<MockConnection>()

// O MSW remove o prefixo "/socket.io/" antes de casar o handler: por isso ws.link('*').
const link = ws.link('*')

export const socketHandler = link.addEventListener('connection', (connection) => {
  const url = new URL(connection.client.url)
  // Conexões sem EIO (ex.: HMR do Vite) seguem para o servidor real.
  if (!url.searchParams.has('EIO')) {
    connection.server.connect()
    return
  }

  const io = toSocketIo(connection)
  const entry: MockConnection = {
    userId: null,
    emit: (event, payload) => io.client.emit(event, payload),
    close: () => connection.client.close(1012, 'mock: dropSocket'),
  }
  connections.add(entry)

  // O binding só decodifica eventos: o CONNECT com auth ('40{"token":"..."}') chega bruto.
  connection.client.addEventListener('message', (event) => {
    const data = event.data
    if (typeof data !== 'string' || !data.startsWith('40')) return
    const body = data.slice(2)
    if (!body.startsWith('{')) return
    try {
      const auth = JSON.parse(body) as { token?: string }
      entry.userId = userIdForToken(auth.token)
    } catch {
      entry.userId = null
    }
  })

  const ping = setInterval(() => connection.client.send('2'), PING_INTERVAL_MS)
  connection.client.addEventListener('close', () => {
    clearInterval(ping)
    connections.delete(entry)
  })
})

onEngineEvent((event) => {
  for (const c of [...connections]) {
    if (event.name === 'order.updated' && c.userId !== event.payload.userId) continue
    c.emit(event.name, event.payload)
  }
})

/** Emite um evento arbitrário (útil para duplicados/antigos). `userId` restringe ao dono. */
export function emitRaw(event: string, payload: unknown, options: { userId?: string } = {}): number {
  let sent = 0
  for (const c of [...connections]) {
    if (options.userId && c.userId !== options.userId) continue
    c.emit(event, payload)
    sent++
  }
  return sent
}

/** Derruba as conexões; o cliente reconecta sozinho. */
export function dropSocket(): number {
  const all = [...connections]
  for (const c of all) c.close()
  return all.length
}

export function connectionCount(): number {
  return connections.size
}
