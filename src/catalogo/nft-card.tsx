import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { FavoriteButton } from './favoritos/favorite-button'
import type { Nft } from '@/domain/schemas'

function isSoldOut(nft: Nft): boolean {
  return nft.editions.every((e) => e.available <= 0)
}

/** Card do catálogo: caixa com a arte e, abaixo, nome e preço (com preço antigo e selo "Esgotado"). */
export function NftCard({ nft }: { nft: Nft }) {
  const soldOut = isSoldOut(nft)
  return (
    <li className="relative">
      <Link to="/nft/$id" params={{ id: nft.id }} className="group block rounded-lg">
        <div className="relative flex aspect-[258/300] items-center justify-center rounded-sm bg-surface px-1 transition-colors group-hover:bg-surface-strong">
          <img src={nft.image} alt={nft.name} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
          {soldOut ? (
            <Badge variant="danger" className="absolute top-2 left-2 bg-background/90">
              Esgotado
            </Badge>
          ) : null}
        </div>
        <p className="mt-3 h-6 truncate text-sm md:text-base text-foreground">
          {nft.name} #{String(nft.number).padStart(3, '0')}
        </p>
        <p className="mt-1.5 flex h-7 items-baseline gap-2 text-sm md:text-base">
          <span className="text-base font-bold text-accent md:text-lg">{nft.priceEth} ETH</span>
          {nft.oldPriceEth ? (
            <span className="text-old-price">
              <span className="sr-only">Preço anterior </span>
              {nft.oldPriceEth} ETH
            </span>
          ) : null}
        </p>
      </Link>
      <FavoriteButton nftId={nft.id} nftName={nft.name} className="absolute top-2 right-2 bg-background/70" />
    </li>
  )
}

/** Mesmas dimensões do card (caixa da arte + duas linhas), para evitar deslocamento de layout. */
export function NftCardSkeleton() {
  return (
    <li aria-hidden="true">
      <Skeleton className="aspect-[258/300] w-full rounded-sm" />
      <Skeleton className="mt-3 h-6 w-3/4" />
      <Skeleton className="mt-1.5 h-7 w-1/3" />
    </li>
  )
}
