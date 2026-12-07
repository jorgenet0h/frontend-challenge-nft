import { useId } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { updateProfile } from '@/api/endpoints'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import type { User } from '@/domain/schemas'
import { applyApiError, ensToLabel, labelToEns } from '../api-errors'
import { CampoEns, CampoTexto } from '../campos'
import { AvatarSection } from './avatar-section'
import { profileFormSchema, type ProfileFormInput, type ProfileFormValues } from './schemas'
import { useApplyUser } from './use-profile'

const toForm = (user: User): ProfileFormInput => ({
  displayName: user.displayName,
  username: user.username,
  email: user.email,
  ens: ensToLabel(user.ensName),
})

/** Dados do perfil + avatar. Os campos entram na grade pelo `contents`; o avatar ocupa a 3ª linha. */
export function ProfileForm({ user }: { user: User }) {
  const uid = useId()
  const { toast } = useToast()
  const apply = useApplyUser()
  const form = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toForm(user),
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors('root')
    try {
      const saved = await updateProfile({
        displayName: values.displayName,
        username: values.username,
        email: values.email,
        ensName: labelToEns(values.ens),
      })
      apply(saved)
      form.reset(toForm(saved))
      toast({ title: 'Perfil atualizado', variant: 'success' })
    } catch (error) {
      const message = applyApiError(error, form.setError, ['displayName', 'username', 'email'])
      if (message) form.setError('root', { type: 'server', message })
    }
  })

  return (
    <div className="grid gap-x-7 gap-y-7 md:grid-cols-2" aria-busy={isSubmitting}>
      <form id={`${uid}-form`} onSubmit={onSubmit} noValidate aria-label="Dados do perfil" className="contents">
        <CampoTexto
          id={`${uid}-nome`}
          label="Nome de exibição"
          required
          autoComplete="nickname"
          error={errors.displayName?.message}
          {...form.register('displayName')}
        />
        <CampoTexto
          id={`${uid}-usuario`}
          label="Nome de usuário"
          required
          autoComplete="username"
          autoCapitalize="none"
          error={errors.username?.message}
          {...form.register('username')}
        />
        <CampoTexto
          id={`${uid}-email`}
          label="E-mail"
          type="email"
          required
          autoComplete="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <CampoEns id={`${uid}-ens`} error={errors.ens?.message} {...form.register('ens')} />
        <div className="flex flex-col items-start gap-3">
          {errors.root?.message ? (
            <p role="alert" className="rounded-md border border-danger/60 px-3 py-2 text-sm text-danger">
              {errors.root.message}
            </p>
          ) : null}
          <Button type="submit" disabled={isSubmitting} className="h-10 rounded-sm px-8 font-bold">
            {isSubmitting ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </form>
      <AvatarSection user={user} />
    </div>
  )
}
