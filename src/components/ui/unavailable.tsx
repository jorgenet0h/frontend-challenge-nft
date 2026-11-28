import type { ComponentProps } from 'react'
import { Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'

export const UNAVAILABLE_MESSAGE = 'Indisponível nesta demonstração'

/**
 * Ações que aparecem no Figma mas estão fora do escopo (Atividade, Ofertas, login social, blog...)
 * nunca simulam sucesso: avisam de forma acessível (região aria-live do toast).
 */
export function useUnavailable() {
  const { toast } = useToast()
  return (feature?: string) =>
    toast({
      title: UNAVAILABLE_MESSAGE,
      description: feature ? `${feature} não faz parte do escopo desta entrega.` : 'Este recurso não faz parte do escopo desta entrega.',
      variant: 'info',
    })
}

/** Botão que, ao ser acionado, mostra o aviso "Indisponível nesta demonstração". */
export function UnavailableButton({
  feature,
  onClick,
  ...props
}: ComponentProps<typeof Button> & { feature?: string }) {
  const notify = useUnavailable()
  return (
    <Button
      {...props}
      onClick={(event) => {
        onClick?.(event)
        notify(feature)
      }}
    />
  )
}

/** Aviso estático (para telas/seções inteiras fora do escopo). */
export function UnavailableNotice({ feature, className, ...props }: ComponentProps<'div'> & { feature?: string }) {
  return (
    <div
      role="note"
      className={cn('flex items-start gap-3 rounded-lg border border-line bg-surface p-4 text-sm text-muted', className)}
      {...props}
    >
      <Info className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
      <p>
        <strong className="text-foreground">{UNAVAILABLE_MESSAGE}.</strong>{' '}
        {feature ? `${feature} não faz parte do escopo desta entrega.` : 'Este recurso não faz parte do escopo desta entrega.'}
      </p>
    </div>
  )
}
