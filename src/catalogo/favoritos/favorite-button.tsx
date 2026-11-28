import { useState } from 'react'
import { Heart } from 'lucide-react'
import { useCurrentUser } from '@/api/session-store'
import { useAuthModal } from '@/auth/use-auth-modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { useFavorites, useToggleFavorite } from './use-favorites'

interface FavoriteButtonProps {
  nftId: string
  nftName: string
  /** `full` = botão com texto (detalhe desktop); `icon` = só o coração (cards e mobile). */
  variant?: 'full' | 'icon'
  className?: string
}

/**
 * Botão de favorito. Visitante é levado ao login (com retorno à página atual); autenticado
 * alterna com atualização otimista. `aria-pressed` reflete o estado e a região `role="status"`
 * anuncia o resultado.
 */
export function FavoriteButton({ nftId, nftName, variant = 'icon', className }: FavoriteButtonProps) {
  const user = useCurrentUser()
  const { openLogin } = useAuthModal()
  const { toast } = useToast()
  const favorites = useFavorites()
  const toggle = useToggleFavorite()
  const [message, setMessage] = useState('')

  const active = Boolean(user && favorites.data?.nftIds.includes(nftId))
  const label = `Favoritar ${nftName}`

  function onClick() {
    if (!user) {
      openLogin()
      return
    }
    const favorite = !active
    setMessage('')
    toggle.mutate(
      { nftId, favorite },
      {
        onSuccess: () => setMessage(favorite ? `${nftName} adicionado aos favoritos` : `${nftName} removido dos favoritos`),
        onError: () => {
          const text = `Não foi possível atualizar os favoritos de ${nftName}. A alteração foi desfeita.`
          setMessage(text)
          toast({ title: 'Favoritos não atualizados', description: text, variant: 'error' })
        },
      },
    )
  }

  return (
    <>
      <Button
        variant={variant === 'full' ? 'outline' : 'ghost'}
        size={variant === 'full' ? 'default' : 'icon-sm'}
        aria-pressed={active}
        aria-label={variant === 'full' ? undefined : label}
        onClick={onClick}
        className={cn(variant === 'full' ? 'h-10 px-4 text-base' : 'rounded-full text-accent', className)}
      >
        <Heart aria-hidden="true" className={cn('size-5', active && 'fill-current')} />
        {variant === 'full' ? <span>Favorito</span> : null}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </>
  )
}
