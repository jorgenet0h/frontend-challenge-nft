import { useEffect, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { isApiError } from '@/api/errors'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useMediaQuery } from '@/hooks/use-media-query'
import { FiltersPanel } from './filters-panel'
import { NftCard, NftCardSkeleton } from './nft-card'
import { CLEARED_FILTERS, PAGE_SIZE, hasActiveFilters, type CatalogoSearch } from './search'
import { useCatalogoNavigation, useCatalogoSearch } from './use-catalogo-navigation'
import { useNftFacets, useNftList } from './use-nft-list'

const GRID_CLASS = 'grid grid-cols-2 gap-x-4 gap-y-8 xl:grid-cols-3 xl:gap-x-8.5 xl:gap-y-14'

const TABS = [
  { value: 'all', label: 'Todos os NFTs' },
  { value: 'new', label: 'Novos lançamentos' },
  { value: 'trending', label: 'Em alta' },
] as const

const SORTS = [
  { value: 'recent', label: 'Listados recentemente' },
  { value: 'price-asc', label: 'Menor preço' },
  { value: 'price-desc', label: 'Maior preço' },
  { value: 'name', label: 'Nome (A-Z)' },
] as const

function SortSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex items-center gap-2 text-[15px] text-muted">
      <span aria-hidden="true">Ordenar por:</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label="Ordenar por" className="h-8 w-auto min-w-48 gap-3 border-0 bg-transparent px-1 text-foreground">
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {SORTS.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg bg-surface px-6 py-16 text-center">
      <h2 className="text-lg font-bold">{filtered ? 'Nenhum NFT encontrado' : 'Nenhum NFT disponível ainda'}</h2>
      <p className="max-w-md text-sm text-muted">
        {filtered ? 'Nenhum NFT corresponde aos filtros escolhidos. Tente outros valores ou remova os filtros.' : 'Volte em breve: novos lançamentos chegam ao catálogo.'}
      </p>
      {filtered ? <Button onClick={onClear}>Limpar filtros</Button> : null}
    </div>
  )
}

function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const message = isApiError(error) ? error.message : 'Não foi possível carregar o catálogo.'
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg bg-surface px-6 py-16 text-center">
      <h2 className="text-lg font-bold">Não foi possível carregar os NFTs</h2>
      <p className="max-w-md text-sm text-muted">{message}</p>
      <Button onClick={onRetry}>Tentar novamente</Button>
    </div>
  )
}

/** Listagem do catálogo com estado na URL (ADR-0001). Hero, promoções e blog vivem em `src/inicio/` (fatia à parte). */
export function CatalogoPage() {
  const search: CatalogoSearch = useCatalogoSearch()
  const nav = useCatalogoNavigation()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const list = useNftList(search)
  const facets = useNftFacets()

  const page = search.page ?? 1
  const data = list.data
  const outOfRange = Boolean(data && data.total > 0 && page > data.totalPages)
  const lastPage = data?.totalPages

  useEffect(() => {
    if (outOfRange && lastPage) nav.replacePage(lastPage)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outOfRange, lastPage])

  const filters = (
    <FiltersPanel search={search} facets={facets.data} facetsLoading={facets.isPending} onChange={nav.update} />
  )
  const sort = <SortSelect value={search.sort ?? 'recent'} onChange={(v) => nav.update({ sort: v === 'recent' ? undefined : (v as CatalogoSearch['sort']) })} />

  const shown = data ?? list.previous
  const loading = list.isLoading || outOfRange
  let statusText = ''
  if (loading) statusText = 'Carregando NFTs…'
  else if (list.isUpdating) statusText = 'Atualizando…'

  let body
  if (list.error) {
    body = <ErrorState error={list.error} onRetry={list.refetch} />
  } else if (loading) {
    body = (
      <ul className={GRID_CLASS} aria-hidden="true" data-testid="nft-skeletons">
        {Array.from({ length: PAGE_SIZE }, (_, i) => (
          <NftCardSkeleton key={i} />
        ))}
      </ul>
    )
  } else if (shown && shown.total === 0) {
    body = <EmptyState filtered={hasActiveFilters(search)} onClear={() => nav.update(CLEARED_FILTERS)} />
  } else if (shown) {
    body = (
      <ul className={GRID_CLASS} aria-label="NFTs do catálogo">
        {shown.items.map((nft) => (
          <NftCard key={nft.id} nft={nft} />
        ))}
      </ul>
    )
  }

  return (
    <Container className="py-8 lg:py-12">
      <h2 className="sr-only">Catálogo de NFTs</h2>
      <div className="lg:grid lg:grid-cols-[310px_minmax(0,1fr)] lg:items-start lg:gap-12">
        {isDesktop ? (
          <aside aria-label="Filtros" className="rounded-lg bg-surface p-6">
            {filters}
          </aside>
        ) : null}

        <section id="catalogo" aria-label="Catálogo" className="min-w-0 scroll-mt-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <Tabs value={search.tab ?? 'all'} onValueChange={(v) => nav.update({ tab: v === 'all' ? undefined : (v as CatalogoSearch['tab']) })}>
              <TabsList aria-label="Recortes do catálogo" className="gap-x-4 border-b-0 md:gap-x-6">
                {TABS.map((t) => (
                  <TabsTrigger key={t.value} value={t.value} aria-controls={undefined} className="text-sm md:text-[15px]">
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {isDesktop ? (
              sort
            ) : (
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm">
                    <SlidersHorizontal aria-hidden="true" />
                    Filtros
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" closeLabel="Fechar filtros" className="overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>Filtros</SheetTitle>
                    <SheetDescription className="sr-only">Filtre e ordene o catálogo de NFTs</SheetDescription>
                  </SheetHeader>
                  {sort}
                  {filters}
                </SheetContent>
              </Sheet>
            )}
          </div>

          <div role="status" aria-live="polite" className="mt-4 min-h-5 text-xs text-muted">
            {statusText}
          </div>

          <div aria-busy={loading || list.isUpdating} className="mt-2">
            {body}
          </div>

          {data && !outOfRange && data.total > 0 ? (
            <Pagination className="mt-10" page={data.page} pageCount={data.totalPages} onPageChange={nav.setPage} />
          ) : null}
        </section>
      </div>
    </Container>
  )
}
