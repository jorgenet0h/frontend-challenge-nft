// Sessão do cliente: token em memória + localStorage, com notificação de mudanças
// (para limpar cache privado e desconectar o socket).
import { useSyncExternalStore } from 'react'
import type { User } from '@/domain/schemas'

export type SessionStatus = 'anonymous' | 'authenticated' | 'expired'

export interface SessionState {
  status: SessionStatus
  token: string | null
  user: User | null
  /** Motivo da última perda de sessão (SESSION_EXPIRED / SESSION_INVALID / LOGOUT). */
  reason: string | null
}

const STORAGE_KEY = 'kurio.session'
const ANONYMOUS: SessionState = { status: 'anonymous', token: null, user: null, reason: null }

function load(): SessionState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return ANONYMOUS
    const parsed = JSON.parse(raw) as { token?: string; user?: User }
    if (parsed.token && parsed.user) {
      return { status: 'authenticated', token: parsed.token, user: parsed.user, reason: null }
    }
  } catch {
    /* storage indisponível ou corrompido */
  }
  return ANONYMOUS
}

function persist(state: SessionState) {
  try {
    if (state.token && state.user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: state.token, user: state.user }))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    /* ignora */
  }
}

let state: SessionState = load()
const listeners = new Set<(next: SessionState, prev: SessionState) => void>()

function set(next: SessionState) {
  const prev = state
  state = next
  persist(next)
  for (const l of [...listeners]) l(next, prev)
}

export const sessionStore = {
  getState: (): SessionState => state,
  getToken: (): string | null => state.token,
  /** Define a sessão autenticada (login/cadastro). */
  setSession(token: string, user: User) {
    set({ status: 'authenticated', token, user, reason: null })
  },
  /** Atualiza os dados do usuário sem trocar o token (perfil). */
  updateUser(user: User) {
    if (state.token) set({ ...state, user })
  },
  /** Sessão perdida (expirada/inválida): mantém o motivo para a UI retomar o contexto. */
  expire(reason: string) {
    set({ status: 'expired', token: null, user: null, reason })
  },
  /** Logout explícito. */
  clear(reason = 'LOGOUT') {
    set({ status: 'anonymous', token: null, user: null, reason })
  },
  subscribe(listener: (next: SessionState, prev: SessionState) => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  /** Recarrega do localStorage (usado em testes). */
  reload() {
    set(load())
  },
}

function subscribeReact(onChange: () => void) {
  return sessionStore.subscribe(onChange)
}

export function useSession(): SessionState {
  return useSyncExternalStore(subscribeReact, sessionStore.getState, sessionStore.getState)
}

export function useCurrentUser(): User | null {
  return useSession().user
}
