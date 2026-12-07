import { z } from 'zod'
import { emailSchema } from '@/domain/schemas'

/** Dados do colecionador (layout "Perfil do colecionador"). Só nome e e-mail seguem no pedido. */
export const checkoutFormSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe ao menos 2 caracteres').max(40, 'Máximo de 40 caracteres'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, 'Use 3 a 20 letras minúsculas, números ou _'),
  email: emailSchema,
  note: z.string().trim().max(200, 'Máximo de 200 caracteres').optional(),
})
export type CheckoutFormInput = z.input<typeof checkoutFormSchema>
export type CheckoutFormValues = z.output<typeof checkoutFormSchema>
