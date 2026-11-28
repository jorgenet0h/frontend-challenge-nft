// Estado do catálogo na URL (ADR-0001 D1/D3): parse tolerante por campo, padrões omitidos e
// normalização para a consulta enviada à API (e para a chave de cache).
import { nftListQuerySchema, type NftListQuery } from '@/domain/schemas'
import { isEthString, parseEth } from '@/lib/eth'
import { queryKeys } from '@/lib/query-keys'

/** Itens por página: default da API, enviado explicitamente (ADR D5). `pageSize` não vive na URL. */
export const PAGE_SIZE = 12

/** Search params da rota `/`: só valores diferentes do padrão aparecem. */
export interface CatalogoSearch {
  q?: string
  collection?: string
  category?: string
  minPrice?: string
  maxPrice?: string
  availability?: 'available'
  tab?: 'new' | 'trending'
  sort?: 'price-asc' | 'price-desc' | 'name'
  page?: number
}

const shape = nftListQuerySchema.shape

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return undefined
}

function text(value: unknown): string | undefined {
  const s = asString(value)?.trim()
  return s ? s : undefined
}

/** Descarta individualmente o que for inválido (vira padrão); nunca lança. */
export function parseCatalogoSearch(raw: Record<string, unknown>): CatalogoSearch {
  const q = text(raw.q)
  const collection = text(raw.collection)
  const category = text(raw.category)

  const priceField = (value: unknown) => {
    const s = text(value)
    return s !== undefined && shape.minPrice.safeParse(s).success && isEthString(s) ? s : undefined
  }
  let minPrice = priceField(raw.minPrice)
  let maxPrice = priceField(raw.maxPrice)
  if (minPrice !== undefined && maxPrice !== undefined && parseEth(minPrice) > parseEth(maxPrice)) {
    ;[minPrice, maxPrice] = [maxPrice, minPrice]
  }

  const availability = shape.availability.safeParse(text(raw.availability))
  const tab = shape.tab.safeParse(text(raw.tab))
  const sort = shape.sort.safeParse(text(raw.sort))
  const page = shape.page.safeParse(asString(raw.page))

  return {
    q,
    collection,
    category,
    minPrice,
    maxPrice,
    availability: availability.success && availability.data === 'available' ? 'available' : undefined,
    tab: tab.success && tab.data !== 'all' ? tab.data : undefined,
    sort: sort.success && sort.data !== 'recent' ? sort.data : undefined,
    page: page.success && page.data > 1 ? page.data : undefined,
  }
}

/** Parâmetros completos (padrões aplicados, `pageSize` explícito): base da requisição e da chave. */
export function toListQuery(search: CatalogoSearch): NftListQuery {
  return nftListQuerySchema.parse({ ...search, pageSize: PAGE_SIZE })
}

export function listQueryKey(search: CatalogoSearch) {
  return queryKeys.nfts.list(toListQuery(search))
}

/** Compara o eco `query` da resposta com os parâmetros atuais (campos opcionais ausentes = vazios). */
export function sameListQuery(a: NftListQuery, b: NftListQuery): boolean {
  return (
    (a.q ?? '') === (b.q ?? '') &&
    (a.collection ?? '') === (b.collection ?? '') &&
    (a.category ?? '') === (b.category ?? '') &&
    (a.minPrice ?? '') === (b.minPrice ?? '') &&
    (a.maxPrice ?? '') === (b.maxPrice ?? '') &&
    a.availability === b.availability &&
    a.tab === b.tab &&
    a.sort === b.sort &&
    a.page === b.page &&
    a.pageSize === b.pageSize
  )
}

/** Filtros ativos (a ordenação e a página não contam). */
export function hasActiveFilters(search: CatalogoSearch): boolean {
  return Boolean(
    search.q || search.collection || search.category || search.minPrice || search.maxPrice || search.availability || search.tab,
  )
}

/** Quantidade de filtros ativos: a faixa de preço conta 1 (mesmo com min e max); ordenação e página não contam. */
export function countActiveFilters(search: CatalogoSearch): number {
  const flags = [search.q, search.collection, search.category, search.minPrice || search.maxPrice, search.availability, search.tab]
  return flags.filter(Boolean).length
}

/** Remove todos os filtros (mantém a ordenação) e volta à página 1. */
export const CLEARED_FILTERS = {
  q: undefined,
  collection: undefined,
  category: undefined,
  minPrice: undefined,
  maxPrice: undefined,
  availability: undefined,
  tab: undefined,
  page: undefined,
} satisfies CatalogoSearch

/** Serialização simples da query string: valores sempre texto ("1.50" não vira número, espaço vira "+"). */
export function parseSearchString(searchStr: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of new URLSearchParams(searchStr)) out[key] = value
  return out
}

export function stringifySearchObject(search: Record<string, unknown>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const s = params.toString()
  return s ? `?${s}` : ''
}
