import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import type { Wallet } from '@/domain/schemas'
import { cn } from '@/lib/utils'
import { NETWORK_LABELS, shortAddress } from './wallet-format'
import { WALLET_PROVIDERS, type WalletProviderId, type useWalletConnection } from './use-wallet-connection'

const cardClass = (checked: boolean) =>
  cn(
    'flex items-center gap-4 rounded-lg bg-surface px-5 py-4 text-left transition-colors',
    checked ? 'ring-1 ring-foreground/70' : 'ring-1 ring-transparent',
  )

/** Carteiras do usuário (`getWallets`): radio por carteira; sem carteira, estado vazio com link. */
export function WalletPicker({
  wallets,
  selectedId,
  onSelect,
  loading,
  error,
  onRetry,
}: {
  wallets: Wallet[]
  selectedId: string | null
  onSelect: (id: string) => void
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  if (error) {
    return (
      <div role="alert" className="rounded-lg bg-surface p-5 text-sm">
        <p>Não foi possível carregar suas carteiras.</p>
        <Button variant="link" className="h-auto p-0" onClick={onRetry}>
          Tentar novamente
        </Button>
      </div>
    )
  }
  if (loading) return <p className="text-sm text-muted">Carregando carteiras…</p>
  if (wallets.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg bg-surface p-5">
        <p className="text-sm font-bold">Você ainda não tem carteira cadastrada</p>
        <p className="text-sm text-muted">Cadastre uma carteira para pagar este pedido.</p>
        <Button asChild>
          <Link to="/wallets">Cadastrar carteira</Link>
        </Button>
      </div>
    )
  }
  return (
    <RadioGroup aria-label="Carteira de pagamento" value={selectedId ?? ''} onValueChange={onSelect}>
      {wallets.map((w) => {
        const id = `wallet-${w.id}`
        return (
          <label key={w.id} htmlFor={id} className={cn(cardClass(w.id === selectedId), 'cursor-pointer')}>
            <RadioGroupItem id={id} value={w.id} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="font-bold">{w.label}</span>
              <span className="truncate text-sm text-muted">{w.ensName ?? shortAddress(w.address)}</span>
              <span className="text-sm text-muted">
                {w.kind === 'primary' ? 'Rede principal' : 'Rede'} {NETWORK_LABELS[w.network]}
              </span>
            </span>
          </label>
        )
      })}
    </RadioGroup>
  )
}

/** Provedor (MetaMask, WalletConnect, Coinbase) e conexão SIMULADA: aprovar, recusar, desconectar. */
export function ConnectionPanel({
  providerId,
  onProvider,
  connection,
  walletLabel,
}: {
  providerId: WalletProviderId
  onProvider: (id: WalletProviderId) => void
  connection: ReturnType<typeof useWalletConnection>
  walletLabel: string | null
}) {
  const provider = WALLET_PROVIDERS.find((p) => p.id === providerId)!
  return (
    <div className="flex flex-col gap-4">
      <RadioGroup aria-label="Provedor da carteira" value={providerId} onValueChange={(v) => onProvider(v as WalletProviderId)} className="gap-3">
        {WALLET_PROVIDERS.map((p) => {
          const id = `provider-${p.id}`
          return (
            <label
              key={p.id}
              htmlFor={id}
              className={cn('flex h-[45px] cursor-pointer items-center gap-4 rounded-sm border px-3 text-sm', p.id === providerId ? 'border-foreground/80' : 'border-line')}
            >
              <RadioGroupItem id={id} value={p.id} />
              {p.label}
            </label>
          )
        })}
      </RadioGroup>

      {connection.status === 'connected' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-success/50 px-4 py-3 text-sm">
          <p role="status">
            Conectado: <strong>{provider.label}</strong> · {walletLabel}
          </p>
          <Button variant="outline" size="sm" onClick={connection.disconnect}>
            Desconectar
          </Button>
        </div>
      ) : null}

      {connection.status === 'requesting' ? (
        <div role="group" aria-label="Solicitação de conexão da carteira" className="flex flex-col gap-3 rounded-md border border-line px-4 py-3 text-sm">
          <p>
            {provider.label} (simulada) solicita permissão para conectar <strong>{walletLabel}</strong>.
          </p>
          <div className="flex gap-3">
            <Button size="sm" onClick={connection.approve}>
              Aprovar
            </Button>
            <Button size="sm" variant="outline" onClick={connection.refuse}>
              Recusar
            </Button>
          </div>
        </div>
      ) : null}

      {connection.status === 'refused' ? (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-danger/60 px-4 py-3 text-sm text-danger">
          <p>Conexão recusada na carteira. Tente novamente ou escolha outro provedor.</p>
          <Button size="sm" variant="outline" onClick={connection.request}>
            Tentar conectar novamente
          </Button>
        </div>
      ) : null}

      {connection.status === 'disconnected' ? (
        <Button variant="outline" disabled={!walletLabel} onClick={connection.request}>
          Conectar carteira
        </Button>
      ) : null}
    </div>
  )
}
