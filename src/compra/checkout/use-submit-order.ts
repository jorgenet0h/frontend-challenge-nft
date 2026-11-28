import { useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { createOrder } from '@/api/endpoints'
import { isApiError } from '@/api/errors'
import { quoteSchema, type CreateOrderInput, type Order, type Quote } from '@/domain/schemas'
import { checkoutStorage, type Attempt } from './checkout-storage'

export type SubmitFailure =
  | { kind: 'quote-changed'; quote: Quote | null; message: string }
  | { kind: 'unavailable'; quote: Quote | null; message: string }
  | { kind: 'timeout'; message: string }
  | { kind: 'session'; message: string }
  | { kind: 'conflict'; message: string }
  | { kind: 'other'; message: string }

export function describeFailure(error: unknown): SubmitFailure {
  if (!isApiError(error)) return { kind: 'other', message: 'Não foi possível enviar o pedido. Seus itens foram mantidos.' }
  const quote = quoteSchema.safeParse((error.details as { quote?: unknown } | undefined)?.quote)
  switch (error.code) {
    case 'QUOTE_CHANGED':
      return { kind: 'quote-changed', quote: quote.success ? quote.data : null, message: error.message }
    case 'AVAILABILITY_CONFLICT':
      return { kind: 'unavailable', quote: quote.success ? quote.data : null, message: error.message }
    case 'TIMEOUT':
    case 'NETWORK_ERROR':
      return {
        kind: 'timeout',
        message:
          'Não recebemos a resposta do servidor. O pedido pode ter sido criado: tentar novamente é seguro e não duplica a compra.',
      }
    case 'SESSION_EXPIRED':
    case 'SESSION_INVALID':
      return { kind: 'session', message: 'Sua sessão expirou. Entre novamente para continuar; o pedido ainda não foi enviado.' }
    case 'IDEMPOTENCY_CONFLICT':
      return { kind: 'conflict', message: 'Esta tentativa conflita com um envio anterior. Revise e envie novamente (uma nova chave será usada).' }
    default:
      return { kind: 'other', message: error.message }
  }
}

/**
 * Envio do pedido com `Idempotency-Key` POR TENTATIVA:
 * - a chave é reutilizada em retries com o MESMO conteúdo (ex.: timeout), inclusive após refresh;
 * - muda quando o conteúdo/cotação muda ou depois que um pedido foi criado (tentativa encerrada);
 * - `IDEMPOTENCY_CONFLICT` descarta a tentativa;
 * - guarda em ref impede dois envios simultâneos (o botão também fica desabilitado).
 */
export function useSubmitOrder(userId: string | null, onCreated: (order: Order) => void) {
  const inFlight = useRef(false)
  const attempt = useRef<Attempt | null>(null)
  const lastInput = useRef<CreateOrderInput | null>(null)

  function keyFor(uid: string, input: CreateOrderInput): string {
    const fingerprint = JSON.stringify(input)
    const stored = attempt.current ?? checkoutStorage.getAttempt(uid)
    if (stored && stored.fingerprint === fingerprint) {
      attempt.current = stored
      return stored.key
    }
    const next: Attempt = { key: crypto.randomUUID(), fingerprint }
    attempt.current = next
    checkoutStorage.setAttempt(uid, next)
    return next.key
  }

  const mutation = useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      try {
        if (!userId) throw new Error('Sessão ausente')
        const key = keyFor(userId, input)
        try {
          return await createOrder(input, key)
        } catch (error) {
          if (isApiError(error) && error.code === 'IDEMPOTENCY_CONFLICT') {
            attempt.current = null
            checkoutStorage.clearAttempt(userId)
          }
          throw error
        }
      } finally {
        inFlight.current = false
      }
    },
    onSuccess: (order) => {
      if (userId) {
        // Pedido criado: a tentativa terminou; o orderId pendente permite recuperar após refresh.
        attempt.current = null
        checkoutStorage.clearAttempt(userId)
        checkoutStorage.setPendingOrderId(userId, order.id)
      }
      onCreated(order)
    },
  })

  function submit(input: CreateOrderInput) {
    if (inFlight.current) return
    inFlight.current = true
    lastInput.current = input
    mutation.mutate(input)
  }

  return {
    mutation,
    failure: mutation.error ? describeFailure(mutation.error) : null,
    /** Dispara o envio; ignora chamadas enquanto outra estiver em andamento. */
    submit,
    /**
     * Reenvia exatamente o último conteúdo (mesma chave de idempotência). Necessário após timeout: o pedido pode
     * ter sido criado e liquidado, e o carrinho vivo já estar vazio, mas o retry deve ser o mesmo pedido.
     */
    retryLast() {
      if (lastInput.current) submit(lastInput.current)
    },
    reset: () => mutation.reset(),
  }
}
