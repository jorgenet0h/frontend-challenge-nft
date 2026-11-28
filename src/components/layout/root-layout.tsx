import { useEffect, useRef, useState, type RefObject } from 'react'
import { Outlet, useRouterState } from '@tanstack/react-router'
import { sessionStore, useCurrentUser } from '@/api/session-store'
import { signOut } from '@/auth/auth-actions'
import { useAuthModal } from '@/auth/use-auth-modal'
import { AuthDialog } from '@/components/auth/auth-dialog'
import { Footer } from '@/components/layout/footer'
import { Header } from '@/components/layout/header'
import { useCartCount } from '@/hooks/use-cart'

/** Sessão perdida durante a navegação: abre o login com redirect para o contexto atual (sem sair da página). */
function useExpiredSessionPrompt() {
  const { openLogin } = useAuthModal()
  useEffect(
    () =>
      sessionStore.subscribe((next, prev) => {
        if (next.status === 'expired' && prev.status === 'authenticated') openLogin()
      }),
    [openLogin],
  )
}

/**
 * Troca de rota em SPA: move o foco para o `<main>` (o link usado deixa de existir ou perde o contexto)
 * e anuncia o título da nova página numa região `role="status"`. Mudar só a query (filtros, modais) não conta.
 */
function useRouteChangeA11y(mainRef: RefObject<HTMLElement | null>) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [announcement, setAnnouncement] = useState('')
  const previous = useRef(pathname) // (comparar com o anterior evita agir na carga inicial, inclusive no StrictMode)
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    // espera o título da rota (efeito dos filhos) antes de anunciar
    const timer = setTimeout(() => {
      mainRef.current?.focus({ preventScroll: true })
      setAnnouncement(document.title)
    }, 50)
    return () => clearTimeout(timer)
  }, [pathname, mainRef])
  return announcement
}

/** Casca do app: link de pular para o conteúdo, header, `<main>` e footer. */
export function RootLayout() {
  const user = useCurrentUser()
  const cartCount = useCartCount()
  const { openLogin, close } = useAuthModal()
  useExpiredSessionPrompt()
  const mainRef = useRef<HTMLElement>(null)
  const announcement = useRouteChangeA11y(mainRef)

  async function handleSignOut() {
    await signOut()
    close() // numa rota privada volta ao início
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only z-[200] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <Header
        user={user ? { displayName: user.displayName, email: user.email, avatarUrl: user.avatarUrl } : null}
        cartCount={cartCount}
        onSignIn={() => openLogin()}
        onSignOut={() => void handleSignOut()}
      />
      <main id="conteudo" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="route-announcer">
        {announcement}
      </div>
      <AuthDialog />
    </div>
  )
}
