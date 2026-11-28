import { useCallback } from 'react'
import { useRouter } from '@tanstack/react-router'
import { sessionStore } from '@/api/session-store'
import { authUrl, currentPath, sanitizeRedirect, type AuthMode } from '@/lib/safe-redirect'

export const PRIVATE_PATHS = ['/checkout', '/profile', '/wallets'] as const

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

/** Abre/fecha o modal de autenticação pela URL (`?auth=login|register&redirect=...`). */
export function useAuthModal() {
  const router = useRouter()

  const open = useCallback(
    (mode: AuthMode, redirect?: string) => {
      const { pathname, searchStr } = router.state.location
      router.history.push(authUrl({ pathname, searchStr }, mode, redirect))
    },
    [router],
  )

  /** Troca login <-> cadastro mantendo o redirect. */
  const switchMode = useCallback(
    (mode: AuthMode) => {
      const { pathname, searchStr } = router.state.location
      router.history.replace(authUrl({ pathname, searchStr }, mode))
    },
    [router],
  )

  /** Fecha o modal; sem sessão numa rota privada, volta ao início. */
  const close = useCallback(() => {
    const { pathname, searchStr } = router.state.location
    const unauthenticated = sessionStore.getState().status !== 'authenticated'
    router.history.replace(unauthenticated && isPrivatePath(pathname) ? '/' : currentPath({ pathname, searchStr }))
  }, [router])

  /** Após autenticar: vai ao `redirect` seguro (ou permanece no contexto atual). */
  const finish = useCallback(() => {
    const { pathname, searchStr } = router.state.location
    const params = new URLSearchParams(searchStr)
    router.history.replace(sanitizeRedirect(params.get('redirect')) ?? currentPath({ pathname, searchStr }))
  }, [router])

  return {
    openLogin: useCallback((redirect?: string) => open('login', redirect), [open]),
    openRegister: useCallback((redirect?: string) => open('register', redirect), [open]),
    switchMode,
    close,
    finish,
  }
}
