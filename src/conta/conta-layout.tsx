import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Download,
  Heart,
  LogOut,
  MapPin,
  Megaphone,
  ShoppingCart,
  TriangleAlert,
  User,
  type LucideIcon,
} from 'lucide-react'
import { signOut } from '@/auth/auth-actions'
import { useAuthModal } from '@/auth/use-auth-modal'
import { Container } from '@/components/layout/container'
import { useUnavailable } from '@/components/ui/unavailable'
import { cn } from '@/lib/utils'

const itemClass =
  'relative flex h-[45px] shrink-0 cursor-pointer items-center gap-3 border-l-[6px] border-transparent px-3.5 text-sm whitespace-nowrap text-accent transition-colors hover:bg-surface-strong/40 lg:w-full'

const UNAVAILABLE: { label: string; icon: LucideIcon }[] = [
  { label: 'Atividade', icon: ShoppingCart },
  { label: 'Lista de interesse', icon: Heart },
  { label: 'Ofertas', icon: Megaphone },
  { label: 'Arquivos baixados', icon: Download },
  { label: 'Suporte', icon: TriangleAlert },
]

/** Casca de "Meu perfil": menu lateral (faixa horizontal no mobile) + conteúdo da seção. */
export function ContaLayout({ active, children }: { active: 'perfil' | 'carteiras'; children: ReactNode }) {
  const unavailable = useUnavailable()
  const { close } = useAuthModal()

  async function handleSignOut() {
    await signOut()
    close()
  }

  return (
    <Container className="grid gap-6 py-6 lg:grid-cols-[310px_minmax(0,1fr)] lg:gap-7 lg:pt-[30px] lg:pb-[26px]">
      <nav aria-label="Menu da conta" className="min-w-0 self-start bg-surface lg:w-[310px]">
        <h2 className="px-3.5 pt-[18px] pb-1.5 text-lg font-bold text-foreground">Meu perfil</h2>
        <ul className="flex overflow-x-auto lg:block lg:overflow-visible">
          <li>
            <Link
              to="/profile"
              aria-current={active === 'perfil' ? 'page' : undefined}
              className={cn(itemClass, active === 'perfil' && 'border-primary')}
            >
              <User className="size-[18px]" aria-hidden="true" />
              Dados do perfil
            </Link>
          </li>
          <li>
            <Link
              to="/wallets"
              aria-current={active === 'carteiras' ? 'page' : undefined}
              className={cn(itemClass, active === 'carteiras' && 'border-primary')}
            >
              <MapPin className="size-[18px]" aria-hidden="true" />
              Carteiras
            </Link>
          </li>
          {UNAVAILABLE.map(({ label, icon: Icon }) => (
            <li key={label}>
              <button type="button" onClick={() => unavailable(label)} className={cn(itemClass, 'text-left')}>
                <Icon className="size-[18px]" aria-hidden="true" />
                {label}
              </button>
            </li>
          ))}
          <li className="lg:border-t lg:border-line">
            <button type="button" onClick={() => void handleSignOut()} className={cn(itemClass, 'font-bold')}>
              <LogOut className="size-[18px]" aria-hidden="true" />
              Sair
            </button>
          </li>
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </Container>
  )
}
