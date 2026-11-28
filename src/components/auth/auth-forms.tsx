import { useForm, type FieldPath, type FieldValues, type UseFormSetError } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { isApiError } from '@/api/errors'
import { signIn, signUp } from '@/auth/auth-actions'
import { Button } from '@/components/ui/button'
import { Field, PasswordField } from './fields'
import {
  loginFormSchema,
  registerFormSchema,
  type LoginFormValues,
  type RegisterFormValues,
} from './schemas'

interface FormProps {
  onSuccess: () => void
  /** "Esqueceu a senha?" e afins: avisa que está fora de escopo. */
  onUnavailable: (feature: string) => void
  /** Texto do botão principal (o mobile do Figma diz "Criar perfil"). */
  submitLabel?: string
}

/** Aplica `ApiError.fields` nos campos do formulário e devolve a mensagem geral, se não houver campo. */
function applyApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  known: readonly string[],
): string {
  if (!isApiError(error)) return 'Não foi possível concluir. Tente novamente.'
  const entries = Object.entries(error.fields ?? {}).filter(([name]) => known.includes(name))
  entries.forEach(([name, message], index) => {
    setError(name as FieldPath<T>, { type: 'server', message }, { shouldFocus: index === 0 })
  })
  if (entries.length > 0) return ''
  if (error.code === 'INVALID_CREDENTIALS') return 'E-mail ou senha incorretos.'
  return error.message
}

function FormError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="rounded-md border border-danger/60 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  ) : null
}

export function LoginForm({ onSuccess, onUnavailable, submitLabel = 'Entrar' }: FormProps) {
  const queryClient = useQueryClient()
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    form.clearErrors('root')
    try {
      await signIn(queryClient, values)
      onSuccess()
    } catch (error) {
      const message = applyApiError(error, form.setError, ['email', 'password'])
      if (message) form.setError('root', { type: 'server', message })
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting} className="flex flex-col gap-3">
      <Field
        id="login-email"
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="contato@email.com"
        error={errors.email?.message}
        {...form.register('email')}
      />
      <PasswordField
        id="login-password"
        label="Senha"
        autoComplete="current-password"
        placeholder="Senha"
        error={errors.password?.message}
        {...form.register('password')}
      />
      <div className="-mt-1 flex justify-end">
        <button
          type="button"
          onClick={() => onUnavailable('A recuperação de senha')}
          className="cursor-pointer text-sm text-accent hover:underline"
        >
          Esqueceu a senha?
        </button>
      </div>
      <FormError message={errors.root?.message ?? ''} />
      <Button type="submit" disabled={isSubmitting} className="mt-6.5 h-15 text-base font-bold md:mt-1 md:h-11.5 md:rounded-sm">
        {isSubmitting ? 'Entrando…' : submitLabel}
      </Button>
    </form>
  )
}

export function RegisterForm({ onSuccess, submitLabel = 'Criar conta' }: Omit<FormProps, 'onUnavailable'>) {
  const queryClient = useQueryClient()
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async ({ confirmPassword: _confirm, ...values }) => {
    form.clearErrors('root')
    try {
      await signUp(queryClient, values)
      onSuccess()
    } catch (error) {
      const message = applyApiError(error, form.setError, ['name', 'email', 'password'])
      if (message) form.setError('root', { type: 'server', message })
    }
  })

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={isSubmitting} className="flex flex-col gap-3">
      <Field
        id="register-name"
        label="Nome de usuário"
        autoComplete="name"
        placeholder="Nome de usuário"
        error={errors.name?.message}
        {...form.register('name')}
      />
      <Field
        id="register-email"
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="Digite seu e-mail"
        error={errors.email?.message}
        {...form.register('email')}
      />
      <PasswordField
        id="register-password"
        label="Senha"
        autoComplete="new-password"
        placeholder="Senha"
        error={errors.password?.message}
        {...form.register('password')}
      />
      <PasswordField
        id="register-confirm"
        label="Confirmar senha"
        autoComplete="new-password"
        placeholder="Confirmar senha"
        error={errors.confirmPassword?.message}
        {...form.register('confirmPassword')}
      />
      <FormError message={errors.root?.message ?? ''} />
      <Button type="submit" disabled={isSubmitting} className="mt-7 h-15 text-base font-bold md:mt-2 md:h-11.5 md:rounded-sm">
        {isSubmitting ? 'Criando…' : submitLabel}
      </Button>
    </form>
  )
}
