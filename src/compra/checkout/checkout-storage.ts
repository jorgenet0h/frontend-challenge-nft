// Persistência local do checkout, por usuário: pedido pendente (recuperação após refresh) e a
// tentativa de envio em andamento (chave de idempotência + impressão digital do conteúdo).
const PENDING_PREFIX = 'kurio.pendingOrder.'
const ATTEMPT_PREFIX = 'kurio.checkoutAttempt.'

export interface Attempt {
  key: string
  fingerprint: string
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* armazenamento indisponível: segue sem persistir */
  }
}

export const checkoutStorage = {
  getPendingOrderId: (userId: string): string | null => read(PENDING_PREFIX + userId),
  setPendingOrderId: (userId: string, orderId: string) => write(PENDING_PREFIX + userId, orderId),
  clearPendingOrderId: (userId: string) => write(PENDING_PREFIX + userId, null),

  getAttempt(userId: string): Attempt | null {
    const raw = read(ATTEMPT_PREFIX + userId)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as Partial<Attempt>
      return typeof parsed.key === 'string' && typeof parsed.fingerprint === 'string'
        ? { key: parsed.key, fingerprint: parsed.fingerprint }
        : null
    } catch {
      return null
    }
  },
  setAttempt: (userId: string, attempt: Attempt) => write(ATTEMPT_PREFIX + userId, JSON.stringify(attempt)),
  clearAttempt: (userId: string) => write(ATTEMPT_PREFIX + userId, null),
}
