import { z } from 'zod'
import { emailSchema, passwordSchema } from '@/domain/schemas'

/** Dados do perfil. `ens` é só a parte antes de ".eth" (o sufixo é fixo na tela). */
export const profileFormSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe ao menos 2 caracteres').max(40, 'Máximo de 40 caracteres'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, 'Use 3 a 20 letras minúsculas, números ou _'),
  email: emailSchema,
  ens: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^([a-z0-9-]+)?$/, 'Use apenas letras, números e hífen'),
})
export type ProfileFormInput = z.input<typeof profileFormSchema>
export type ProfileFormValues = z.output<typeof profileFormSchema>

export const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirme a nova senha'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'A confirmação não confere com a nova senha',
  })
export type PasswordFormValues = z.infer<typeof passwordFormSchema>
