import { useId, useRef, useState, type ChangeEvent } from 'react'
import { UserRound } from 'lucide-react'
import { removeAvatar, setAvatar } from '@/api/endpoints'
import { isApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES, type User } from '@/domain/schemas'
import { useApplyUser } from './use-profile'

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** Valida formato e tamanho ANTES de enviar. Devolve a mensagem de erro ou `null`. */
export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!(AVATAR_MIME_TYPES as readonly string[]).includes(file.type)) return 'Use uma imagem PNG, JPEG ou WebP.'
  if (file.size > AVATAR_MAX_BYTES) return `A imagem deve ter no máximo ${AVATAR_MAX_BYTES / 1024} KB.`
  return null
}

export function AvatarSection({ user }: { user: User }) {
  const inputId = useId()
  const errorId = `${inputId}-erro`
  const fileRef = useRef<HTMLInputElement>(null)
  const apply = useApplyUser()
  const { toast } = useToast()
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const shown = preview ?? user.avatarUrl

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const invalid = validateAvatarFile(file)
    if (invalid) {
      setError(invalid)
      return
    }
    setError('')
    setBusy(true)
    try {
      const dataUrl = await readAsDataUrl(file)
      setPreview(dataUrl)
      apply(await setAvatar({ dataUrl }))
      toast({ title: 'Avatar atualizado', variant: 'success' })
    } catch (e) {
      setError(isApiError(e) ? (e.fields?.avatar ?? e.message) : 'Não foi possível enviar a imagem.')
    } finally {
      setPreview(null)
      setBusy(false)
    }
  }

  async function onRemove() {
    setError('')
    setBusy(true)
    try {
      apply(await removeAvatar())
      toast({ title: 'Avatar removido', variant: 'success' })
    } catch (e) {
      setError(isApiError(e) ? e.message : 'Não foi possível remover a imagem.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2" aria-busy={busy}>
      <span id={`${inputId}-rotulo`} className="text-sm">
        Avatar
      </span>
      <div className="flex items-center gap-4">
        <div className="flex size-[50px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-accent ring-1 ring-border">
          {shown ? (
            <img src={shown} alt={`Avatar de ${user.displayName}`} className="size-full object-cover" />
          ) : (
            <UserRound className="size-6" aria-label="Sem avatar" role="img" />
          )}
        </div>
        <input
          ref={fileRef}
          id={inputId}
          type="file"
          accept={AVATAR_MIME_TYPES.join(',')}
          aria-labelledby={`${inputId}-rotulo`}
          aria-describedby={error ? errorId : `${inputId}-dica`}
          aria-invalid={error ? true : undefined}
          onChange={(e) => void onFile(e)}
          className="sr-only"
        />
        <Button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="h-10 rounded-sm px-5 font-bold">
          Alterar
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy || !user.avatarUrl}
          onClick={() => void onRemove()}
          className="h-10 px-2 font-normal hover:bg-transparent hover:text-accent"
        >
          Remover
        </Button>
      </div>
      <p id={`${inputId}-dica`} className="text-xs text-muted">
        PNG, JPEG ou WebP, até {AVATAR_MAX_BYTES / 1024} KB.
      </p>
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  )
}
