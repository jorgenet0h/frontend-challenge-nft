import { useId } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { changePassword } from '@/api/endpoints'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { applyApiError } from '../api-errors'
import { CampoSenha } from '../campos'
import { passwordFormSchema, type PasswordFormValues } from './schemas'

const EMPTY: PasswordFormValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** "Alterar senha": a senha atual é conferida pela API (erro volta no campo). */
export function PasswordForm() {
  const uid = useId()
  const { toast } = useToast()
  const form = useForm<PasswordFormValues>({ resolver: zodResolver(passwordFormSchema), defaultValues: EMPTY })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    form.clearErrors('root')
    try {
      await changePassword({ currentPassword, newPassword })
      form.reset(EMPTY)
      toast({ title: 'Senha alterada', description: 'Use a nova senha no próximo acesso.', variant: 'success' })
    } catch (error) {
      const message = applyApiError(error, form.setError, ['currentPassword', 'newPassword'])
      if (message) form.setError('root', { type: 'server', message })
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting} aria-labelledby={`${uid}-titulo`} className="flex flex-col gap-5">
      <h2 id={`${uid}-titulo`} className="text-base font-bold">
        Alterar senha
      </h2>
      <CampoSenha
        id={`${uid}-atual`}
        label="Senha atual"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register('currentPassword')}
      />
      <CampoSenha
        id={`${uid}-nova`}
        label="Nova senha"
        autoComplete="new-password"
        error={errors.newPassword?.message}
        {...form.register('newPassword')}
      />
      <CampoSenha
        id={`${uid}-confirmar`}
        label="Confirmar nova senha"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...form.register('confirmPassword')}
      />
      {errors.root?.message ? (
        <p role="alert" className="rounded-md border border-danger/60 px-3 py-2 text-sm text-danger">
          {errors.root.message}
        </p>
      ) : null}
      <Button type="submit" disabled={isSubmitting} className="h-10 w-fit rounded-sm px-8 font-bold">
        {isSubmitting ? 'Alterando…' : 'Alterar senha'}
      </Button>
    </form>
  )
}
