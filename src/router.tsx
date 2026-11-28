import { createRootRoute, createRoute, createRouter, Link } from '@tanstack/react-router'
import { RootLayout } from '@/components/layout/root-layout'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { Placeholder } from '@/routes/placeholder'
import { Styleguide } from '@/routes/styleguide'

// Rotas por código (sem geração de arquivos). As telas reais entram nas fatias seguintes; por ora
// cada rota renderiza um placeholder dentro do layout.

function NotFound() {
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

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
})

/** Parâmetros de busca da home; a fatia do catálogo estende (filtros, ordenação, página). */
export interface HomeSearch {
  q?: string
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  validateSearch: (search: Record<string, unknown>): HomeSearch => ({
    q: typeof search.q === 'string' && search.q.trim() ? search.q : undefined,
  }),
  component: () => <Placeholder title="Início" note="Catálogo, hero e blog entram na fatia 3." />,
})

const nftRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/nft/$id',
  component: function NftPage() {
    const { id } = nftRoute.useParams()
    return <Placeholder title={`Detalhe do NFT ${id}`} note="Galeria, edições e favoritos entram na fatia 4." />
  },
})

const cartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cart',
  component: () => <Placeholder title="Carrinho" note="Resumo e cupom entram na fatia 5." />,
})

const checkoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/checkout',
  component: () => <Placeholder title="Pagamento" note="Pagamento e confirmação entram na fatia 6." />,
})

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profile',
  component: () => <Placeholder title="Perfil do colecionador" note="Edição de perfil entra na fatia 8." />,
})

const walletsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/wallets',
  component: () => <Placeholder title="Carteiras" note="Carteiras principal e secundária entram na fatia 8." />,
})

const styleguideRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/styleguide',
  component: Styleguide,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  nftRoute,
  cartRoute,
  checkoutRoute,
  profileRoute,
  walletsRoute,
  styleguideRoute,
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
  defaultNotFoundComponent: NotFound,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
