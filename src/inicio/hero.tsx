import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Container } from '@/components/layout/container'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useDestaques } from './use-destaques'

/** Hero da Início: texto de boas-vindas e, ao lado, o NFT em destaque (primeiros "Em alta" da API). */
export function Hero() {
  const { data, isPending } = useDestaques()
  const items = data?.items ?? []
  const [selected, setSelected] = useState(0)
  const nft = items[Math.min(selected, items.length - 1)]

  return (
    <section aria-labelledby="hero-title" className="pt-4 pb-0 md:pt-8 md:pb-12">
      <Container>
        <div className="relative grid grid-cols-[1fr_128px] items-start gap-4 rounded-xl bg-surface p-5 md:grid-cols-[1fr_300px] md:gap-8 md:bg-transparent md:p-0 lg:grid-cols-[1fr_450px] lg:gap-0">
          <div className="flex min-h-32 flex-col md:min-h-0 lg:px-10 lg:pt-[44px]">
            <p className="text-[13px] tracking-wide text-foreground md:text-base">Bem-vindo à Kurio</p>
            <h1
              id="hero-title"
              className="mt-2 text-xl leading-7 font-bold uppercase md:mt-3 md:text-4xl md:leading-[1.4] lg:max-w-[520px] lg:text-[43px] lg:leading-[70px]"
            >
              Seja dono do futuro da arte digital
            </h1>
            <p className="mt-3 max-w-[560px] text-xs leading-5 text-muted md:mt-4 md:text-sm md:leading-6">
              Descubra NFTs selecionados de criadores emergentes e consagrados. Colecione arte digital rara, apoie artistas e tenha uma parte da cultura da internet.
            </p>
            <Button asChild className="mt-4 w-fit px-6 md:mt-6 md:h-10 md:px-[27px] md:text-base">
              <a href="#catalogo">EXPLORAR</a>
            </Button>
          </div>

          <div className="relative aspect-square w-full">
            {isPending ? (
              <Skeleton className="size-full rounded-lg md:rounded-xl" />
            ) : nft ? (
              <Link to="/nft/$id" params={{ id: nft.id }} className="group block size-full rounded-lg md:rounded-xl">
                <img
                  src={nft.image}
                  alt={`${nft.name} #${String(nft.number).padStart(3, '0')}`}
                  width={450}
                  height={450}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full rounded-lg object-cover md:rounded-xl"
                />
                <span className="absolute right-2 bottom-2 left-2 hidden rounded-md bg-background/85 px-3 py-2 text-sm md:block">
                  <span className="block truncate font-bold">
                    {nft.name} #{String(nft.number).padStart(3, '0')}
                  </span>
                  <span className="text-accent">{nft.priceEth} ETH</span>
                </span>
              </Link>
            ) : (
              <div className="flex size-full items-center justify-center rounded-lg bg-surface p-4 text-center text-xs text-muted md:rounded-xl md:text-sm">
                Nenhum NFT em destaque no momento.
              </div>
            )}
          </div>

          {items.length > 1 ? (
            <div
              role="group"
              aria-label="Escolher NFT em destaque"
              className="col-span-2 -mt-1 flex items-center justify-center md:col-span-1 md:justify-start lg:absolute lg:right-[560px] lg:bottom-[47px] lg:mt-0"
            >
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Destaque ${i + 1} de ${items.length}: ${item.name}`}
                  aria-pressed={i === selected}
                  onClick={() => setSelected(i)}
                  className="flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-full"
                >
                  <span className={cn('block h-2 rounded-full bg-accent transition-all', i === selected ? 'w-5' : 'w-2 opacity-70')} />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </Container>
    </section>
  )
}
