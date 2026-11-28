import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { createWallet, updateWallet } from '@/api/endpoints'
import { useCurrentUser } from '@/api/session-store'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { networkSchema, type Wallet } from '@/domain/schemas'
import { queryKeys } from '@/lib/query-keys'
import { NETWORK_LABELS } from '@/compra/checkout/wallet-format'
import { applyApiError, ensToLabel, labelToEns } from '../api-errors'
import { Campo, CampoEns, CampoTexto, inputClass } from '../campos'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { isSameWalletAddress, walletFormSchema, type WalletFormValues } from './schemas'

export type WalletKind = Wallet['kind']

export const walletToForm = (wallet: Wallet | null | undefined): WalletFormValues => ({
  label: wallet?.label ?? '',
  address: wallet?.address ?? '',
  network: wallet?.network ?? 'ethereum',
  ens: ensToLabel(wallet?.ensName),
  referralCode: wallet?.referralCode ?? '',
})

/** Formulário de uma carteira: cadastra (sem `wallet`) ou edita (com `wallet`). */
export function WalletForm({
  kind,
  wallet,
  initial,
  main,
  onSaved,
}: {
  kind: WalletKind
  wallet: Wallet | null
  /** Valores iniciais quando não há carteira (ex.: "Igual à carteira principal"). */
  initial?: WalletFormValues
  /** Carteira principal do usuário; o endereço da secundária não pode repeti-la. */
  main?: Wallet | null
  onSaved?: () => void
}) {
  const uid = useId()
  const queryClient = useQueryClient()
  const user = useCurrentUser()
  const { toast } = useToast()
  const form = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: wallet ? walletToForm(wallet) : (initial ?? walletToForm(null)),
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors('root')
    if (main && isSameWalletAddress(values.address, main.address)) {
      form.setError(
        'address',
        { type: 'validate', message: 'Este endereço já é o da carteira principal' },
        { shouldFocus: true },
      )
      return
    }
    const input = {
      label: values.label,
      address: values.address,
      network: values.network,
      kind,
      ensName: labelToEns(values.ens),
      referralCode: values.referralCode || null,
    }
    try {
      const saved = wallet ? await updateWallet(wallet.id, input) : await createWallet(input)
      form.reset(walletToForm(saved))
      if (user) await queryClient.invalidateQueries({ queryKey: queryKeys.wallets(user.id) })
      toast({ title: wallet ? 'Carteira atualizada' : 'Carteira cadastrada', variant: 'success' })
      onSaved?.()
    } catch (error) {
      const message = applyApiError(error, form.setError, ['label', 'address', 'network', 'referralCode'])
      if (message) form.setError('root', { type: 'server', message })
    }
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-busy={isSubmitting}
      aria-label={kind === 'primary' ? 'Carteira principal' : 'Carteira secundária'}
      className="grid gap-x-7 gap-y-7 md:grid-cols-2"
    >
      <CampoTexto
        id={`${uid}-apelido`}
        label="Apelido da carteira"
        required
        autoComplete="off"
        error={errors.label?.message}
        {...form.register('label')}
      />
      <Campo id={`${uid}-rede`} label="Rede" required error={errors.network?.message}>
        {({ id, describedBy, invalid }) => (
          <div className="relative">
          <select
            id={id}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={cn(
              'h-10 w-full appearance-none rounded-sm border border-line bg-background px-3 text-sm text-foreground focus-visible:border-accent aria-invalid:border-danger',
            )}
            {...form.register('network')}
          >
            {networkSchema.options.map((n) => (
              <option key={n} value={n}>
                {NETWORK_LABELS[n]}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-accent" aria-hidden="true" />
          </div>
        )}
      </Campo>
      <CampoTexto
        id={`${uid}-endereco`}
        label="Endereço da carteira"
        required
        placeholder="Endereço 0x da carteira"
        autoComplete="off"
        spellCheck={false}
        error={errors.address?.message}
        {...form.register('address')}
      />
      <CampoEns id={`${uid}-ens`} error={errors.ens?.message} {...form.register('ens')} />
      <Campo id={`${uid}-indicacao`} label="Código de indicação" error={errors.referralCode?.message} hint="Opcional.">
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            autoComplete="off"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className={inputClass}
            {...form.register('referralCode')}
          />
        )}
      </Campo>
      <div className="flex flex-col items-start gap-3 md:col-span-2">
        {errors.root?.message ? (
          <p role="alert" className="rounded-md border border-danger/60 px-3 py-2 text-sm text-danger">
            {errors.root.message}
          </p>
        ) : null}
        <Button type="submit" disabled={isSubmitting} className="h-[40px] rounded-sm px-5 font-bold">
          {isSubmitting ? 'Salvando…' : 'Salvar carteira'}
        </Button>
      </div>
    </form>
  )
}
