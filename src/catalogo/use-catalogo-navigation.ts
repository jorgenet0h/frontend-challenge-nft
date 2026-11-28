import { getRouteApi, useNavigate } from '@tanstack/react-router'
import type { CatalogoSearch } from './search'

const homeRoute = getRouteApi('/')

/** Search params atuais da rota `/` (já validados). */
export const useCatalogoSearch = () => homeRoute.useSearch()

/** Mudanças de estado do catálogo: sempre uma navegação `push`, preservando os demais parâmetros. */
export function useCatalogoNavigation() {
  const navigate = useNavigate({ from: '/' })
  return {
    /** Muda filtros/aba/ordenação: remove `page` (volta à página 1). */
    update(patch: Partial<CatalogoSearch>) {
      void navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) })
    },
    /** Muda só a página. */
    setPage(page: number) {
      void navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) })
    },
    /** Corrige uma página fora do intervalo sem criar entrada no histórico. */
    replacePage(page: number) {
      void navigate({ search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }), replace: true })
    },
  }
}
