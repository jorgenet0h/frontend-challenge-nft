import type { ComponentType } from 'react'
import { createRootRoute, createRoute, createRouter, Link, redirect, type RouterHistory } from '@tanstack/react-router'
import { sessionStore } from '@/api/session-store'
import { RootLayout } from '@/components/layout/root-layout'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { NftDetailPage } from '@/catalogo/detalhe/nft-detail-page'
import { CartPage } from '@/compra/carrinho/cart-page'
import { CheckoutPage } from '@/compra/checkout/checkout-page'
import { OrderPage } from '@/compra/pedido/order-page'
import { InicioPage } from '@/inicio/inicio-page'
import { parseCatalogoSearch, parseSearchString, stringifySearchObject, type CatalogoSearch } from '@/catalogo/search'
import { CarteirasPage } from '@/conta/carteiras/carteiras-page'
import { PerfilPage } from '@/conta/perfil/perfil-page'
import { Styleguide } from '@/routes/styleguide'
import { HOME_TITLE, useDocumentTitle } from '@/hooks/use-document-title'
import { parseAuthMode, sanitizeRedirect, type AuthMode } from '@/lib/safe-redirect'

// Rotas por código (sem geração de arquivos). As telas reais entram nas fatias seguintes; por ora
// cada rota renderiza um placeholder dentro do layout.

function NotFound() {
  useDocumentTitle('Página não encontrada')
  return (
    <Container className="py-24 text-center">
      <p className="text-sm text-accent">Erro 404</p>
      <h1 className="mt-2 text-3xl font-bold">Página não encontrada</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">O endereço que você acessou não existe ou foi movido.</p>
      <Button asChild className="mt-8">
        <Link to="/">Voltar ao início</Link>
      </Button>
    </Container>
  )
}

/** Parâmetros globais do modal de autenticação (valem em qualquer rota). */
export interface AuthSearch {
  auth?: AuthMode
  redirect?: string
}

const rootRoute = createRootRoute({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    auth: parseAuthMode(search.auth),
    redirect: sanitizeRedirect(search.redirect),
  }),
  component: RootLayout,
  notFoundComponent: NotFound,
})

/** Rotas privadas: sem sessão, redireciona ao login preservando o destino. */
function requireSession({ location, cause }: { location: { href: string }; cause: string }) {
  // Sessão expirada com a página já aberta ("stay"): o modal de login abre por cima, sem perder o contexto.
  if (cause === 'stay' && sessionStore.getState().status === 'expired') return
  if (!sessionStore.getToken()) {
    throw redirect({ to: '/', search: { auth: 'login', redirect: sanitizeRedirect(location.href) } })
  }
}

/** Envolve a tela de uma rota estática com o `document.title` dela. */
function titled(title: string, Page: ComponentType) {
  return function TitledRoute() {
    useDocumentTitle(title)
    return <Page />
  }
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>): CatalogoSearch => parseCatalogoSearch(search),
  component: titled(HOME_TITLE, InicioPage),
})

const nftRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/nft/$id',
  component: function NftPage() {
    const { id } = nftRoute.useParams()
    return <NftDetailPage id={id} />
  },
})

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cart',
  component: titled('Carrinho', CartPage),
})

const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/checkout',
  beforeLoad: requireSession,
  component: titled('Pagamento', CheckoutPage),
})

const orderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/order/$id',
  beforeLoad: requireSession,
  component: function OrderRoute() {
    const { id } = orderRoute.useParams()
    useDocumentTitle('Pedido')
    return <OrderPage id={id} />
  },
})

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  beforeLoad: requireSession,
  component: titled('Perfil do colecionador', PerfilPage),
})

const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/wallets',
  beforeLoad: requireSession,
  component: titled('Carteiras', CarteirasPage),
})

const styleguideRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/styleguide',
  component: titled('Guia de estilo', Styleguide),
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  nftRoute,
  cartRoute,
  checkoutRoute,
  orderRoute,
  profileRoute,
  walletsRoute,
  styleguideRoute,
])

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    // Query string em texto puro: "1.50" e "Kurio Apes" chegam à rota exatamente como digitados.
    parseSearch: parseSearchString,
    stringifySearch: stringifySearchObject,
    defaultPreload: 'intent',
    scrollRestoration: true,
    defaultNotFoundComponent: NotFound,
  })
}

export const router = createAppRouter()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
