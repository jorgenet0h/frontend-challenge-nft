import { useEffect } from 'react'
import { Outlet } from '@tanstack/react-router'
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

/** Casca do app: link de pular para o conteúdo, header, `<main>` e footer. */
export function RootLayout() {
  const user = useCurrentUser()
  const cartCount = useCartCount()
  const { openLogin, close } = useAuthModal()
  useExpiredSessionPrompt()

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
      <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <AuthDialog />
    </div>
  )
}
