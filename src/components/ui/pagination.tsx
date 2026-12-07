import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface PaginationProps {
  /** Página atual, base 1. */
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  className?: string
}

const itemClass =
  'flex size-8.5 cursor-pointer items-center justify-center rounded-sm border border-line text-sm text-foreground transition-colors hover:bg-surface disabled:pointer-events-none disabled:opacity-40'

/** Lista de páginas ("1 2 3 4 >") com `aria-current="page"` na atual e botões anterior/próxima. */
export function Pagination({ page, pageCount, onPageChange, className }: PaginationProps) {
  if (pageCount <= 1) return null
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)
  return (
    <nav aria-label="Paginação" className={cn('flex justify-end', className)}>
      <ul className="flex items-center gap-2">
        {page > 1 ? (
          <li>
            <button type="button" className={itemClass} aria-label="Página anterior" onClick={() => onPageChange(page - 1)}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
          </li>
        ) : null}
        {pages.map((p) => (
          <li key={p}>
            <button
              type="button"
              aria-label={`Página ${p}`}
              aria-current={p === page ? 'page' : undefined}
              className={cn(itemClass, p === page && 'border-primary bg-primary font-bold text-primary-foreground hover:bg-primary')}
              onClick={() => p !== page && onPageChange(p)}
            >
              {p}
            </button>
          </li>
        ))}
        {page < pageCount ? (
          <li>
            <button type="button" className={itemClass} aria-label="Próxima página" onClick={() => onPageChange(page + 1)}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}
