// Redirect pós-login: só caminhos internos (evita open redirect) e helpers de URL do modal.
const BASE = 'http://kurio.invalid'

/** Devolve um caminho interno normalizado (`/x?y#z`) ou `undefined` se o valor não for seguro. */
export function sanitizeRedirect(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) return undefined
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 0x20 || code === 0x7f || char === '\\') return undefined
  }
  if (!value.startsWith('/') || value.startsWith('//')) return undefined
  let url: URL
  try {
    url = new URL(value, BASE)
  } catch {
    return undefined
  }
  if (url.origin !== BASE) return undefined
  // Evita laço: o destino não pode reabrir o modal.
  url.searchParams.delete('auth')
  url.searchParams.delete('redirect')
  return url.pathname + url.search + url.hash
}

export type AuthMode = 'login' | 'register'

export function parseAuthMode(value: unknown): AuthMode | undefined {
  return value === 'login' || value === 'register' ? value : undefined
}

interface LocationLike {
  pathname: string
  searchStr?: string
}

/** Caminho atual sem os parâmetros do modal. */
export function currentPath(location: LocationLike): string {
  const params = new URLSearchParams(location.searchStr ?? '')
  params.delete('auth')
  params.delete('redirect')
  const search = params.toString()
  return location.pathname + (search ? `?${search}` : '')
}

/** URL atual com o modal aberto; `redirect` padrão = o já existente ou o contexto atual. */
export function authUrl(location: LocationLike, mode: AuthMode, redirect?: string): string {
  const params = new URLSearchParams(location.searchStr ?? '')
  const safe = sanitizeRedirect(redirect ?? params.get('redirect') ?? currentPath(location))
  params.delete('auth')
  params.delete('redirect')
  params.set('auth', mode)
  if (safe) params.set('redirect', safe)
  return `${location.pathname}?${params.toString()}`
}
