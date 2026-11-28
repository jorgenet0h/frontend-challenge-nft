import { Container } from '@/components/layout/container'
import { Skeleton } from '@/components/ui/skeleton'
import { GALLERY_CLASS, LAYOUT_CLASS } from './layout-classes'

/** Esqueleto com as mesmas caixas do detalhe (miniaturas, imagem, título, edições, botões) para não deslocar o layout. */
export function DetalheSkeleton() {
  return (
    <Container className="min-h-dvh pt-6 pb-16" data-testid="detalhe-skeleton">
      <p role="status" className="sr-only">
        Carregando NFT…
      </p>
      <Skeleton className="h-6 w-40" />
      <div className={`mt-4 ${LAYOUT_CLASS}`} aria-hidden="true">
        <div className={GALLERY_CLASS}>
          <div className="hidden gap-4 lg:order-1 lg:flex lg:flex-col">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="size-25 shrink-0 rounded-sm" />
            ))}
          </div>
          <Skeleton className="aspect-square w-full rounded-sm lg:order-2 lg:size-111" />
        </div>
        <div className="space-y-4 lg:order-3">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-6 w-2/3" />
        </div>
      </div>
    </Container>
  )
}
