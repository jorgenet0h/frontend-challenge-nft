import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import type { Wallet } from '@/domain/schemas'
import { MensagemErro } from '../campos'
import { ContaLayout } from '../conta-layout'
import { WalletForm, walletToForm, type WalletKind } from './wallet-form'
import { useWallets } from './use-wallets'

function WalletSection({
  kind,
  wallet,
  main,
}: {
  kind: WalletKind
  wallet: Wallet | null
  /** Carteira principal (origem de "Igual à carteira principal" na secundária). */
  main: Wallet | null
}) {
  const uid = useId()
  const primary = kind === 'primary'
  const title = primary ? 'Carteira principal' : 'Carteira secundária'
  const [open, setOpen] = useState(primary)
  const [same, setSame] = useState(false)
  const showForm = Boolean(wallet) || open
  const canCopy = !primary && !wallet && Boolean(main)

  return (
    <section aria-labelledby={`${uid}-titulo`} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h2 id={`${uid}-titulo`} className="text-base font-bold">
            {title}
          </h2>
          {primary ? (
            <p className="mt-1 text-sm text-muted">Estas carteiras ficam disponíveis no pagamento e para receber NFTs comprados.</p>
          ) : !showForm ? (
            <p className="mt-1 text-sm text-muted">Você ainda não adicionou uma carteira secundária.</p>
          ) : null}
        </div>
        <div className="flex items-center gap-4 text-sm">
          {canCopy ? (
            <label className="flex cursor-pointer items-center gap-2">
              <Checkbox
                checked={same}
                onCheckedChange={(v) => {
                  setSame(v === true)
                  if (v === true) setOpen(true)
                }}
              />
              Igual à carteira principal
            </label>
          ) : null}
          {!showForm ? (
            <Button
              type="button"
              variant="link"
              aria-label={`Adicionar ${title.toLowerCase()}`}
              onClick={() => setOpen(true)}
              className="h-auto p-0 font-bold"
            >
              Adicionar
            </Button>
          ) : null}
        </div>
      </div>
      {showForm ? (
        <WalletForm
          key={`${wallet?.id ?? 'nova'}-${same}`}
          kind={kind}
          wallet={wallet}
          main={main}
          initial={same && main ? { ...walletToForm(main), label: '' } : undefined}
        />
      ) : null}
    </section>
  )
}

function CarteirasSkeleton() {
  return (
    <div role="status" aria-label="Carregando carteiras" className="flex flex-col gap-6">
      <Skeleton className="h-5 w-48" />
      <div className="grid gap-x-7 gap-y-6 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-36" />
    </div>
  )
}

export function CarteirasPage() {
  const query = useWallets()
  const wallets = query.data?.wallets
  const main = wallets?.find((w) => w.kind === 'primary') ?? null
  const secondary = wallets?.find((w) => w.kind === 'secondary') ?? null
  return (
    <ContaLayout active="carteiras">
      <h1 className="sr-only">Carteiras</h1>
      {query.isError && !wallets ? (
        <MensagemErro onRetry={() => void query.refetch()}>Não foi possível carregar as suas carteiras.</MensagemErro>
      ) : !wallets ? (
        <CarteirasSkeleton />
      ) : (
        <div className="flex flex-col gap-10">
          <WalletSection kind="primary" wallet={main} main={null} />
          <WalletSection kind="secondary" wallet={secondary} main={main} />
        </div>
      )}
    </ContaLayout>
  )
}
