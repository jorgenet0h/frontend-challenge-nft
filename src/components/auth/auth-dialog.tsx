import { useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { useSession } from '@/api/session-store'
import { useAuthModal } from '@/auth/use-auth-modal'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { UNAVAILABLE_MESSAGE } from '@/components/ui/unavailable'
import { useIsMobile } from '@/hooks/use-media-query'
import { parseAuthMode, type AuthMode } from '@/lib/safe-redirect'
import { cn } from '@/lib/utils'
import { LoginForm, RegisterForm } from './auth-forms'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h5.9a5.04 5.04 0 0 1-2.19 3.31v2.77h3.54c2.08-1.92 3.25-4.74 3.25-8.32Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.54-2.77c-.98.66-2.24 1.06-3.74 1.06-2.87 0-5.3-1.94-6.17-4.55H2.18v2.86A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.83 14.08a6.6 6.6 0 0 1 0-4.16V7.06H2.18a11 11 0 0 0 0 9.88l3.65-2.86Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.64l3.15-3.15A10.57 10.57 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.65 2.86C6.7 7.32 9.13 5.38 12 5.38Z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#3b5998" d="M14 8V6.5c0-.7.2-1 1.2-1H17V2.2C16.6 2.1 15.6 2 14.500 2 12 2 10.400 3.500 10.400 6.200V8H7.500v3.500h2.900V22H14V11.500h2.700L17.200 8H14Z" />
    </svg>
  )
}

const socialClass =
  'flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-transparent text-sm text-muted hover:bg-background md:rounded-sm md:h-10 md:text-xs'

/**
 * Modal de Login/Cadastro. O estado vive na URL (`?auth=login|register&redirect=`), então acesso
 * direto, refresh e voltar do navegador funcionam. No mobile ocupa a tela (frames do Figma).
 */
export function AuthDialog() {
  const search = useRouterState({ select: (s) => s.location.search }) as { auth?: unknown }
  const mode = parseAuthMode(search.auth)
  const { close, switchMode, finish } = useAuthModal()
  const session = useSession()
  const isMobile = useIsMobile()
  const [notice, setNotice] = useState<string | null>(null)
  // O modal abre pela URL (sem Radix Trigger): guardamos quem tinha o foco para devolvê-lo ao fechar.
  const opener = useRef<HTMLElement | null>(null)

  return (
    <Dialog open={mode !== undefined} onOpenChange={(open) => !open && close()}>
      {mode ? (
        <DialogContent
          key={mode}
          closeLabel="Fechar"
          onCloseAutoFocus={(event) => {
            // devolve o foco a quem abriu o modal; se ele não existe mais (ex.: "Entrar" virou menu), vai ao conteúdo
            event.preventDefault()
            const target = opener.current && document.contains(opener.current) ? opener.current : document.getElementById('conteudo')
            opener.current = null
            target?.focus({ preventScroll: true })
          }}
          onOpenAutoFocus={(event) => {
            // foco no primeiro campo (não na aba "Entrar")
            setNotice(null)
            const active = document.activeElement
            // ao trocar login <-> cadastro o foco estaria dentro do próprio diálogo: mantém o opener original
            if (active instanceof HTMLElement && active !== document.body && !active.closest('[role=dialog]')) opener.current = active
            const first = event.currentTarget instanceof HTMLElement ? event.currentTarget.querySelector('input') : null
            if (first) {
              event.preventDefault()
              first.focus()
            }
          }}
          className={cn(
            'gap-0 p-0',
            // mobile: tela cheia
            'max-md:top-0 max-md:left-0 max-md:h-dvh max-md:max-h-none max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:border-b-0 max-md:bg-background',
            // desktop: caixa de 500 px a 160 px do topo
            'md:top-39.5 md:translate-y-0 md:rounded-lg',
          )}
        >
          <AuthBody
            mode={mode}
            isMobile={isMobile}
            expired={session.status === 'expired'}
            notice={notice}
            setNotice={setNotice}
            onSwitch={switchMode}
            onSuccess={finish}
          />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

interface BodyProps {
  mode: AuthMode
  isMobile: boolean
  expired: boolean
  notice: string | null
  setNotice: (notice: string | null) => void
  onSwitch: (mode: AuthMode) => void
  onSuccess: () => void
}

function AuthBody({ mode, isMobile, expired, notice, setNotice, onSwitch, onSuccess }: BodyProps) {
  const isLogin = mode === 'login'
  const unavailable = (feature: string) => setNotice(`${UNAVAILABLE_MESSAGE}. ${feature} não faz parte do escopo desta entrega.`)

  return (
    <div className="flex flex-col px-6 pt-33 pb-10 md:px-19.5 md:pt-12 md:pb-0">
      <p className="mb-21.5 text-center text-[32px] leading-none font-bold tracking-[0.1em] md:hidden" aria-hidden="true">
        KURIO
      </p>

      <div className="hidden items-center justify-center text-xl md:flex" role="group" aria-label="Escolha entre entrar e criar conta">
        <button
          type="button"
          aria-current={isLogin ? 'true' : undefined}
          onClick={() => onSwitch('login')}
          className={cn('cursor-pointer pr-2 font-bold', isLogin ? 'text-accent' : 'text-foreground')}
        >
          Entrar
        </button>
        <span className="h-5 w-px bg-primary" aria-hidden="true" />
        <button
          type="button"
          aria-current={!isLogin ? 'true' : undefined}
          onClick={() => onSwitch('register')}
          className={cn('cursor-pointer pl-2 font-bold', !isLogin ? 'text-accent' : 'text-foreground')}
        >
          Criar conta
        </button>
      </div>

      <DialogTitle className="mb-8 text-center text-xl md:sr-only">
        {isLogin ? 'Entrar' : isMobile ? 'Criar perfil de colecionador' : 'Criar conta'}
      </DialogTitle>
      <DialogDescription className="mb-5 text-center text-xs font-normal text-foreground max-md:sr-only md:-mx-7 md:mt-8">
        {isLogin
          ? 'Entre para gerenciar sua carteira, coleção e perfil de criador.'
          : 'Crie seu perfil de colecionador e conecte uma carteira quando quiser.'}
      </DialogDescription>

      {expired ? (
        <p role="alert" className="mb-4 rounded-md border border-danger/60 px-3 py-2 text-sm text-danger">
          Sua sessão expirou. Entre novamente para continuar de onde parou.
        </p>
      ) : null}

      {isLogin ? (
        <LoginForm onSuccess={onSuccess} onUnavailable={unavailable} />
      ) : (
        <RegisterForm onSuccess={onSuccess} submitLabel={isMobile ? 'Criar perfil' : 'Criar conta'} />
      )}

      <div className="relative mt-12 mb-3.5 flex items-center justify-center md:-mx-19.5 md:mt-6 md:mb-4">
        <span className="absolute inset-x-0 top-1/2 h-px bg-border" aria-hidden="true" />
        <span className="relative bg-background px-3 text-xs md:bg-surface">Ou continue com</span>
      </div>

      <div className="flex flex-col gap-3 md:gap-3">
        <button type="button" className={socialClass} onClick={() => unavailable('O login com Google')}>
          <GoogleIcon />
          Continuar com Google
        </button>
        <button type="button" className={socialClass} onClick={() => unavailable('O login com Facebook')}>
          <FacebookIcon />
          Continuar com Facebook
        </button>
      </div>

      {notice ? (
        <p role="status" className="mt-4 rounded-md border border-line px-3 py-2 text-center text-xs text-muted">
          {notice}
        </p>
      ) : null}

      <p className="mt-10.5 text-center text-base text-muted md:hidden">
        {isLogin ? 'Novo na Kurio? ' : 'Já tem uma conta? '}
        <button type="button" onClick={() => onSwitch(isLogin ? 'register' : 'login')} className="cursor-pointer text-muted hover:text-accent">
          {isLogin ? 'Crie uma conta' : 'Entre'}
        </button>
      </p>
      <div className="hidden h-24 md:block" aria-hidden="true" />
    </div>
  )
}
