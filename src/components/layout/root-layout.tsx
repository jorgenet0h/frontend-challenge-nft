import { Outlet } from '@tanstack/react-router'
import { Footer } from '@/components/layout/footer'
import { Header } from '@/components/layout/header'
import { useCurrentUser } from '@/api/session-store'

/** Casca do app: link de pular para o conteúdo, header, `<main>` e footer. */
export function RootLayout() {
  const user = useCurrentUser()
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only z-[200] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      {/* cartCount: ligado ao carrinho na fatia 5; user: sessão (fatia 2 liga o modal de login). */}
      <Header user={user ? { displayName: user.displayName, avatarUrl: user.avatarUrl } : null} cartCount={0} />
      <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
