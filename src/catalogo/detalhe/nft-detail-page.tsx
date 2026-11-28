import { useState } from 'react'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { Link, useNavigate } from '@tanstack/react-router'
import { Minus, Plus, Search, ShoppingCart, Star } from 'lucide-react'
import { isApiError } from '@/api/errors'
import { Container } from '@/components/layout/container'
import { LinkedinIcon, TwitterIcon } from '@/components/layout/icons'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { UnavailableButton } from '@/components/ui/unavailable'
import type { Nft } from '@/domain/schemas'
import { useAddToCart, useCart } from '@/hooks/use-cart'
import { cn } from '@/lib/utils'
import { NftCard } from '../nft-card'
import { FavoriteButton } from '../favoritos/favorite-button'
import { DetalheSkeleton } from './detalhe-skeleton'
import { GALLERY_CLASS, LAYOUT_CLASS } from './layout-classes'
import { clampQuantity, defaultEdition, isEditionAvailable, maxQuantity } from './quantidade'
import { useCollectionNfts, useNftDetail } from './use-nft-detail'

const THUMBS = [0, 1, 2, 3]

function NotFoundState() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm text-accent">Erro 404</p>
      <h1 className="mt-2 text-3xl font-bold">NFT não encontrado</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">Este NFT não existe ou foi removido do catálogo.</p>
      <Button asChild className="mt-8">
        <Link to="/">Voltar ao catálogo</Link>
      </Button>
    </Container>
  )
}

function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Container className="py-24">
      <div role="alert" className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-lg bg-surface px-6 py-16 text-center">
        <h1 className="text-lg font-bold">Não foi possível carregar o NFT</h1>
        <p className="max-w-md text-sm text-muted">{isApiError(error) ? error.message : 'Tente novamente em instantes.'}</p>
        <Button onClick={onRetry}>Tentar novamente</Button>
      </div>
    </Container>
  )
}

function Gallery({ nft }: { nft: Nft }) {
  const [selected, setSelected] = useState(0)
  return (
    <div className={GALLERY_CLASS}>
      <ul aria-label="Miniaturas" className="hidden gap-4 lg:order-1 lg:flex lg:flex-col lg:self-start">
        {THUMBS.map((i) => (
          <li key={i} className="shrink-0">
            <button
              type="button"
              aria-pressed={selected === i}
              aria-label={`Ver imagem ${i + 1} de ${nft.name}`}
              onClick={() => setSelected(i)}
              className={cn(
                'block size-16 cursor-pointer overflow-hidden rounded-sm border-2 bg-surface sm:size-20 lg:size-25',
                selected === i ? 'border-primary' : 'border-transparent',
              )}
            >
              <img src={nft.image} alt="" className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <div className="relative flex aspect-square items-center justify-center rounded-sm bg-surface p-3 sm:p-5 lg:order-2 lg:size-111">
        <img fetchPriority="high" src={nft.image} alt={`${nft.name} #${String(nft.number).padStart(3, '0')}`} className="aspect-square w-full rounded-3xl object-cover" />
        <UnavailableButton
          feature="O zoom da imagem"
          variant="ghost"
          size="icon-sm"
          aria-label="Ampliar imagem"
          className="absolute top-6 right-6 rounded-full bg-background/80 text-foreground sm:top-8 sm:right-8"
        >
          <Search aria-hidden="true" className="size-5" />
        </UnavailableButton>
      </div>
    </div>
  )
}

function EditionChips({ nft, value, onChange }: { nft: Nft; value: string | undefined; onChange: (id: string) => void }) {
  const selected = nft.editions.find((e) => e.id === value)
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Edição">
      {nft.editions.map((edition) => {
        const available = isEditionAvailable(edition)
        const checked = edition.id === value
        return (
          <button
            key={edition.id}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={!available}
            onClick={() => onChange(edition.id)}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm transition-colors',
              checked ? 'border-accent bg-surface text-accent' : 'border-line text-muted hover:border-accent',
              !available && 'cursor-not-allowed border-dashed opacity-60 hover:border-line',
            )}
          >
            <span className={cn(!available && 'line-through')}>{edition.label}</span>
            {!available ? (
              <>
                {' '}
                <span className="text-xs uppercase">esgotada</span>
              </>
            ) : null}
          </button>
        )
      })}
      {selected ? (
        <span className="inline-flex h-7 items-center rounded-full border border-line/60 px-3 text-sm text-muted uppercase">
          {isEditionAvailable(selected) ? 'Aberta' : 'Esgotada'}
        </span>
      ) : null}
    </div>
  )
}

function QuantityStepper({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  const round = 'size-9 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover'
  return (
    <div role="group" aria-label="Quantidade" className="flex items-center gap-4">
      <Button size="icon-sm" className={round} aria-label="Diminuir quantidade" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus aria-hidden="true" className="size-5" />
      </Button>
      <output aria-live="polite" aria-label="Quantidade selecionada" className="min-w-4 text-center text-base">
        {max > 0 ? value : 0}
      </output>
      <Button size="icon-sm" className={round} aria-label="Aumentar quantidade" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus aria-hidden="true" className="size-5" />
      </Button>
    </div>
  )
}

function Purchase({ nft }: { nft: Nft }) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const cart = useCart()
  const add = useAddToCart()
  const [editionId, setEditionId] = useState(() => defaultEdition(nft)?.id)
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const edition = nft.editions.find((e) => e.id === editionId)
  const inCart = cart.items.find((i) => i.nftId === nft.id && i.editionId === editionId)?.quantity ?? 0
  const max = maxQuantity(nft, edition, inCart)
  const qty = clampQuantity(quantity, max)
  const soldOut = nft.editions.every((e) => !isEditionAvailable(e))
  const disabled = max <= 0 || add.isPending

  let hint = ''
  if (soldOut) hint = 'Todas as edições deste NFT estão esgotadas.'
  else if (edition && inCart > 0 && max === 0) hint = 'Você já tem o máximo permitido desta edição no carrinho.'
  else if (edition) hint = `Disponíveis: ${edition.available}. Limite por pedido: ${nft.maxPerOrder}.`

  function submit(goToCart: boolean) {
    if (!edition || disabled) return
    setError(null)
    add.mutate(
      { nftId: nft.id, editionId: edition.id, quantity: qty },
      {
        onSuccess: () => {
          if (goToCart) void navigate({ to: '/cart' })
          else toast({ title: 'Adicionado ao carrinho', description: `${nft.name} (${edition.label}) × ${qty}`, variant: 'success' })
        },
        onError: (e) => setError(isApiError(e) ? e.message : 'Não foi possível adicionar ao carrinho.'),
      },
    )
  }

  return (
    <>
      <div className="mt-4 text-sm font-bold">Edição:</div>
      <div className="mt-3">
        <EditionChips
          nft={nft}
          value={editionId}
          onChange={(id) => {
            setEditionId(id)
            setQuantity(1)
          }}
        />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4 lg:flex-nowrap">
        <span className="text-base text-muted lg:hidden" aria-hidden="true">
          Qtd.
        </span>
        <QuantityStepper value={qty} max={max} onChange={setQuantity} />
        <p className="ml-auto text-xl font-bold text-accent lg:hidden">{nft.priceEth} ETH</p>
        <div className="flex w-full items-center gap-3 lg:ml-auto lg:w-auto">
          <Button
            size="lg"
            className="h-14 flex-1 rounded-full text-base font-bold lg:h-10 lg:flex-none lg:rounded-md lg:px-8 lg:text-sm lg:uppercase"
            disabled={disabled}
            onClick={() => submit(true)}
          >
            Comprar<span className="lg:hidden"> NFT</span>
          </Button>
          <Button variant="outline" size="icon" className="size-14 rounded-full lg:size-10 lg:rounded-md" aria-label="Adicionar ao carrinho" disabled={disabled} onClick={() => submit(false)}>
            <ShoppingCart aria-hidden="true" className="size-5" />
          </Button>
          <FavoriteButton nftId={nft.id} nftName={nft.name} variant="full" className="hidden lg:inline-flex" />
        </div>
      </div>
      <p className="mt-3 text-sm text-muted" role="status">
        {hint}
      </p>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </>
  )
}

function Info({ nft }: { nft: Nft }) {
  const code = String(nft.number).padStart(3, '0')
  return (
    <div className="min-w-0 lg:order-3 lg:pl-1.25">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-bold lg:text-3xl">
          {nft.name} #{code}
        </h1>
        <FavoriteButton nftId={nft.id} nftName={nft.name} className="lg:hidden" />
      </div>
      <div className="mt-2 hidden items-center justify-between gap-4 border-b border-line/60 pb-3 lg:flex">
        <p className="flex items-baseline gap-3">
          <span className="text-2xl font-bold text-accent">{nft.priceEth} ETH</span>
          {nft.oldPriceEth ? (
            <span className="text-old-price">
              <span className="sr-only">Preço anterior </span>
              {nft.oldPriceEth} ETH
            </span>
          ) : null}
        </p>
        <UnavailableButton feature="As avaliações" variant="link" className="h-auto max-w-full gap-2 whitespace-normal p-0 text-left text-foreground no-underline">
          <span className="flex" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} className="size-4 fill-accent text-accent" />
            ))}
          </span>
          Avaliações de colecionadores
        </UnavailableButton>
      </div>
      <p className="mt-4 text-sm font-bold">Sobre este NFT:</p>
      <p className="mt-2 text-sm leading-6 text-muted">{nft.description}</p>
      <Purchase key={nft.id} nft={nft} />
      <dl className="mt-6 space-y-3 text-sm text-muted [&_dd]:inline [&_dt]:inline">
        <div>
          <dt>ID do token: </dt>
          <dd>#{String(nft.number).padStart(4, '0')}</dd>
        </div>
        <div>
          <dt>Coleção: </dt>
          <dd>{nft.collection}</dd>
        </div>
        <div>
          <dt>Atributos: </dt>
          <dd>{nft.attributes.join(', ')}</dd>
        </div>
      </dl>
      <div className="mt-3 flex items-center gap-3 text-sm font-bold">
        <span>Compartilhar este NFT:</span>
        <UnavailableButton feature="Compartilhar" variant="ghost" size="icon-sm" aria-label="Compartilhar no LinkedIn">
          <LinkedinIcon aria-hidden="true" className="size-4" />
        </UnavailableButton>
        <UnavailableButton feature="Compartilhar" variant="ghost" size="icon-sm" aria-label="Compartilhar no X">
          <TwitterIcon aria-hidden="true" className="size-4" />
        </UnavailableButton>
      </div>
    </div>
  )
}

function Details({ nft }: { nft: Nft }) {
  return (
    <section aria-labelledby="detalhes-titulo" className="mt-12 lg:mt-20">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-1 border-b border-line/60">
        <h2 id="detalhes-titulo" className="-mb-px border-b-2 border-primary pb-1 text-lg font-bold text-accent">
          Detalhes do NFT
        </h2>
        <UnavailableButton feature="As avaliações" variant="ghost" className="h-auto max-w-full whitespace-normal px-0 text-left pb-1 text-lg font-normal hover:bg-transparent hover:text-accent">
          Avaliações de colecionadores
        </UnavailableButton>
      </div>
      <p className="mt-4 text-sm leading-6 text-muted">{nft.description}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <UnavailableButton feature="O histórico de atividade" variant="outline" size="sm">
          Atividade
        </UnavailableButton>
        <UnavailableButton feature="As ofertas" variant="outline" size="sm">
          Fazer oferta
        </UnavailableButton>
        <UnavailableButton feature="A lista de acompanhamento" variant="outline" size="sm">
          Acompanhar
        </UnavailableButton>
      </div>
    </section>
  )
}

function MoreFromCollection({ nft }: { nft: Nft }) {
  const { items, isPending } = useCollectionNfts(nft.collection, nft.id)
  if (!isPending && items.length === 0) return null
  return (
    <section aria-labelledby="colecao-titulo" className="mt-12 lg:mt-20">
      <h2 id="colecao-titulo" className="border-b border-line/60 pb-2 text-lg font-bold text-accent">
        Mais desta coleção
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
        {isPending
          ? Array.from({ length: 5 }, (_, i) => (
              <li key={i} aria-hidden="true">
                <Skeleton className="aspect-[219/255] w-full rounded-sm" />
              </li>
            ))
          : items.map((item) => <NftCard key={item.id} nft={item} />)}
      </ul>
    </section>
  )
}

/** Tela Detalhes do NFT (`/nft/$id`). */
export function NftDetailPage({ id }: { id: string }) {
  const query = useNftDetail(id)
  const notFoundError = query.isError && isApiError(query.error) && query.error.status === 404
  useDocumentTitle(
    query.data ? `${query.data.name} #${String(query.data.number).padStart(3, '0')}` : notFoundError ? 'NFT não encontrado' : 'Detalhes do NFT',
  )
  if (query.isPending) return <DetalheSkeleton />
  if (query.isError) {
    const notFound = isApiError(query.error) && query.error.status === 404
    return notFound ? <NotFoundState /> : <ErrorState error={query.error} onRetry={() => void query.refetch()} />
  }
  const nft = query.data
  return (
    <Container className="pt-6 pb-16">
      <nav aria-label="Trilha de navegação" className="text-sm font-bold">
        <Link to="/" className="hover:text-accent">
          Início
        </Link>
        {' / '}
        <span aria-current="page">Mercado</span>
      </nav>
      <div className={`mt-4 ${LAYOUT_CLASS}`}>
        <Gallery nft={nft} />
        <Info nft={nft} />
      </div>
      <Details nft={nft} />
      <MoreFromCollection nft={nft} />
    </Container>
  )
}
