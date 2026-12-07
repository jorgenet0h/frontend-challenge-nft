import { Skeleton } from '@/components/ui/skeleton'
import { LIST_CLASS, PAGE_GRID, ROW_CLASS, SUMMARY_CLASS } from './layout-classes'

export function CartRowSkeleton() {
  return (
    <li aria-hidden="true" className={ROW_CLASS}>
      <Skeleton className="size-[100px] rounded-none lg:size-[70px]" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-3/4 bg-surface-strong" />
        <Skeleton className="h-4 w-1/2 bg-surface-strong" />
      </div>
      <Skeleton className="hidden h-5 w-20 bg-surface-strong lg:block" />
      <Skeleton className="h-6 w-20 bg-surface-strong" />
      <Skeleton className="hidden h-5 w-24 bg-surface-strong lg:block" />
    </li>
  )
}

export function SummarySkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-[50px] w-full lg:h-10" />
      <div className="space-y-5 pt-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex justify-between">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-20" />
          </div>
        ))}
      </div>
      <div className="flex justify-between pt-3">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-28" />
      </div>
      <Skeleton className="h-[60px] w-full rounded-full lg:h-[41px] lg:rounded-md" />
    </div>
  )
}

/** Esqueleto da página inteira (lista + resumo) com as mesmas dimensões do conteúdo. */
export function CartSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div data-testid="cart-skeleton" role="status" aria-label="Carregando o carrinho" className={PAGE_GRID}>
      <ul className={LIST_CLASS + ' lg:mt-[53px]'}>
        {Array.from({ length: rows }, (_, i) => (
          <CartRowSkeleton key={i} />
        ))}
      </ul>
      <div className={SUMMARY_CLASS}>
        <SummarySkeleton />
      </div>
    </div>
  )
}
