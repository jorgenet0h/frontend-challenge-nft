import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { LogOut, Menu, Search, ShoppingCart, X } from 'lucide-react'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useUnavailable } from '@/components/ui/unavailable'
import { cn } from '@/lib/utils'

export interface HeaderUser {
  displayName: string
  email?: string
  avatarUrl: string | null
}

export interface HeaderProps {
  /** Itens no carrinho (badge sobre o ícone). */
  cartCount?: number
  /** Usuário autenticado; `null` mostra o botão "Entrar". */
  user?: HeaderUser | null
  /** Acionado por "Entrar" (abre o modal de login). Sem handler, mostra um aviso. */
  onSignIn?: () => void
  /** Acionado por "Sair" no menu do usuário. */
  onSignOut?: () => void
}

type NavKey = 'inicio' | 'mercado' | 'criadores' | 'aprenda'

const NAV: { key: NavKey; label: string; to?: '/' }[] = [
  { key: 'inicio', label: 'Início', to: '/' },
  { key: 'mercado', label: 'Mercado', to: '/' },
  { key: 'criadores', label: 'Criadores' },
  { key: 'aprenda', label: 'Aprenda' },
]

function useActiveNav(): NavKey {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  if (pathname === '/') return 'inicio'
  if (/^\/(nft|cart|checkout)/.test(pathname)) return 'mercado'
  return 'inicio'
}

const navItemClass =
  'relative flex h-17.25 cursor-pointer items-center border-b-[3px] border-transparent pt-0.75 text-base text-foreground transition-colors hover:text-accent'

export function Header({ cartCount = 0, user = null, onSignIn, onSignOut }: HeaderProps) {
  const active = useActiveNav()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const navigate = useNavigate()
  const unavailable = useUnavailable()
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const urlQuery = useRouterState({ select: (s) => (s.location.pathname === '/' ? (s.location.search as { q?: string }).q : undefined) ?? '' })
  const [query, setQuery] = useState(urlQuery)
  // O campo reflete o `q` da URL (voltar, link compartilhado, limpar filtros).
  const [syncedUrlQuery, setSyncedUrlQuery] = useState(urlQuery)
  if (syncedUrlQuery !== urlQuery) {
    setSyncedUrlQuery(urlQuery)
    setQuery(urlQuery)
  }

  const signIn = onSignIn ?? (() => unavailable('O login'))

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    const q = query.trim()
    setSearchOpen(false)
    // Na home preserva os filtros e volta à página 1; fora dela abre o catálogo só com a busca.
    void navigate({
      to: '/',
      search: (prev: Record<string, unknown>) => ({ ...(pathname === '/' ? prev : {}), q: q || undefined, page: undefined }),
    })
  }

  const cartLabel = cartCount > 0 ? `Carrinho, ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}` : 'Carrinho vazio'

  return (
    <header className="bg-background">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4 md:border-b md:border-line md:grid md:h-17.25 md:grid-cols-[1fr_auto_1fr]">
          <Link to="/" className="w-fit text-sm font-semibold tracking-[0.1em] text-foreground md:pt-3" aria-label="Kurio, página inicial">
            KURIO
          </Link>

          <nav aria-label="Principal" className="relative -left-6 hidden items-end gap-10 md:flex">
            {NAV.map((item) => {
              const isActive = item.key === active
              const className = cn(navItemClass, isActive && 'border-primary font-bold text-accent')
              return item.to ? (
                <Link key={item.key} to={item.to} className={className} aria-current={isActive && pathname === item.to ? 'page' : undefined}>
                  {item.label}
                </Link>
              ) : (
                <button key={item.key} type="button" className={className} onClick={() => unavailable(item.label)}>
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="flex items-center justify-end gap-3 md:gap-6.5 md:pt-3">
            <button
              type="button"
              aria-label="Buscar"
              aria-expanded={searchOpen}
              aria-controls="header-search"
              onClick={() => setSearchOpen((v) => !v)}
              className="hidden size-10 cursor-pointer items-center justify-center rounded-md text-foreground hover:text-accent md:flex md:size-6"
            >
              <Search className="size-6" aria-hidden="true" />
            </button>

            <Link to="/cart" aria-label={cartLabel} className="relative flex size-10 items-center justify-center rounded-md text-foreground hover:text-accent md:size-6">
              <ShoppingCart className="size-6" aria-hidden="true" />
              {cartCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-2 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] leading-none font-bold text-primary-foreground"
                >
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              ) : null}
            </Link>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Menu do usuário ${user.displayName}`}
                    className="hidden size-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-bold text-primary-foreground md:flex"
                  >
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt="" className="size-full object-cover" />
                    ) : (
                      user.displayName.slice(0, 1).toUpperCase()
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>{user.email ?? user.displayName}</DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link to="/profile">Meu perfil</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/wallets">Carteiras</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => onSignOut?.()}>
                    <LogOut className="size-4" aria-hidden="true" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button onClick={signIn} className="hidden h-8.75 gap-1 px-2.25 text-base md:ml-2.5 md:inline-flex">
                <LogOut className="size-5" aria-hidden="true" />
                Entrar
              </Button>
            )}

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menu"
                  className="flex size-10 cursor-pointer items-center justify-center rounded-md text-foreground hover:text-accent md:hidden"
                >
                  <Menu className="size-6" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" closeLabel="Fechar menu">
                <SheetHeader>
                  <SheetTitle>Menu</SheetTitle>
                  <SheetDescription className="sr-only">Navegação principal do Kurio</SheetDescription>
                </SheetHeader>
                <nav aria-label="Menu móvel" className="flex flex-col gap-1">
                  {NAV.map((item) =>
                    item.to ? (
                      <SheetClose asChild key={item.key}>
                        <Link to={item.to} className={cn('rounded-md px-2 py-3 text-base hover:bg-background', item.key === active && 'font-bold text-accent')}>
                          {item.label}
                        </Link>
                      </SheetClose>
                    ) : (
                      <button
                        key={item.key}
                        type="button"
                        className="cursor-pointer rounded-md px-2 py-3 text-left text-base hover:bg-background"
                        onClick={() => {
                          setMenuOpen(false)
                          unavailable(item.label)
                        }}
                      >
                        {item.label}
                      </button>
                    ),
                  )}
                  {user ? (
                    <>
                      <SheetClose asChild>
                        <Link to="/profile" className="rounded-md px-2 py-3 text-base hover:bg-background">
                          Meu perfil
                        </Link>
                      </SheetClose>
                      <SheetClose asChild>
                        <Link to="/wallets" className="rounded-md px-2 py-3 text-base hover:bg-background">
                          Carteiras
                        </Link>
                      </SheetClose>
                    </>
                  ) : null}
                </nav>
                {user ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMenuOpen(false)
                      onSignOut?.()
                    }}
                  >
                    <LogOut aria-hidden="true" />
                    Sair
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setMenuOpen(false)
                      signIn()
                    }}
                  >
                    <LogOut aria-hidden="true" />
                    Entrar
                  </Button>
                )}
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <form role="search" onSubmit={submitSearch} className="relative pb-4 md:hidden">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 -mt-2 text-accent" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Buscar NFTs"
            placeholder="Explorar coleções"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-lg border-0 bg-surface pl-10"
          />
        </form>

        {searchOpen ? (
          <form
            id="header-search"
            role="search"
            onSubmit={submitSearch}
            onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
            className="flex items-center gap-3 py-3"
          >
            <Input
              autoFocus
              type="search"
              aria-label="Buscar NFTs"
              placeholder="Buscar NFTs por nome…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Button type="submit">Buscar</Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Fechar busca" onClick={() => setSearchOpen(false)}>
              <X aria-hidden="true" />
            </Button>
          </form>
        ) : null}
      </Container>
    </header>
  )
}
