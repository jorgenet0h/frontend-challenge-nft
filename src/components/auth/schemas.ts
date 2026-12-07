import { z } from 'zod'
import { loginInputSchema, registerInputSchema } from '@/domain/schemas'

export const loginFormSchema = loginInputSchema

export const registerFormSchema = registerInputSchema
  .extend({ confirmPassword: z.string().min(1, 'Confirme a senha') })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem',
  })

export type LoginFormValues = z.input<typeof loginFormSchema>
export type RegisterFormValues = z.input<typeof registerFormSchema>
