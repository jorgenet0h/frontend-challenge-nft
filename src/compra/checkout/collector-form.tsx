import { useId, type ReactNode } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { networkSchema, type Network } from '@/domain/schemas'
import type { CheckoutFormInput, CheckoutFormValues } from './schemas'
import { NETWORK_LABELS } from './wallet-format'

function Field({ label, required, error, hint, children, id }: { label: string; required?: boolean; error?: string; hint?: string; children: (a: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode; id: string }) {
  const errorId = `${id}-erro`
  const hintId = `${id}-dica`
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} required={required} className="text-base lg:text-sm">
        {label}
      </Label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}

const inputClass = 'h-10 rounded-sm border-line bg-transparent px-4'

/** "Perfil do colecionador": só nome e e-mail seguem no pedido; o resto é apresentação/validação local. */
export function CollectorForm({
  form,
  network,
  onNetwork,
  onValid,
}: {
  form: UseFormReturn<CheckoutFormInput, unknown, CheckoutFormValues>
  network: Network
  onNetwork: (network: Network) => void
  onValid: (values: CheckoutFormValues) => void
}) {
  const uid = useId()
  const { register, formState } = form
  const { errors } = formState
  return (
    <form id="checkout-form" noValidate onSubmit={form.handleSubmit(onValid)} className="grid gap-x-6 gap-y-5 md:grid-cols-2">
      <Field id={`${uid}-nome`} label="Nome de exibição" required error={errors.displayName?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} autoComplete="name" required aria-invalid={invalid || undefined} aria-describedby={describedBy} className={inputClass} {...register('displayName')} />
        )}
      </Field>
      <Field id={`${uid}-usuario`} label="Nome de usuário" required error={errors.username?.message} hint="Definido no seu perfil.">
        {({ id, describedBy, invalid }) => (
          <Input id={id} autoComplete="username" required aria-invalid={invalid || undefined} aria-describedby={describedBy} className={inputClass} {...register('username')} />
        )}
      </Field>
      <Field id={`${uid}-email`} label="E-mail" required error={errors.email?.message}>
        {({ id, describedBy, invalid }) => (
          <Input id={id} type="email" autoComplete="email" required aria-invalid={invalid || undefined} aria-describedby={describedBy} className={inputClass} {...register('email')} />
        )}
      </Field>
      <Field id={`${uid}-rede`} label="Rede" required>
        {({ id }) => (
          <select
            id={id}
            value={network}
            onChange={(e) => onNetwork(networkSchema.parse(e.target.value))}
            className="h-10 w-full rounded-sm border border-line bg-background px-3 text-sm text-foreground focus-visible:border-accent"
          >
            {networkSchema.options.map((n) => (
              <option key={n} value={n}>
                {NETWORK_LABELS[n]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="md:col-span-2">
        <Field id={`${uid}-obs`} label="Observação do colecionador (opcional)" error={errors.note?.message}>
          {({ id, describedBy, invalid }) => (
            <Textarea id={id} rows={4} aria-invalid={invalid || undefined} aria-describedby={describedBy} className="rounded-sm border-line bg-transparent md:max-w-[350px]" {...register('note')} />
          )}
        </Field>
      </div>
    </form>
  )
}
