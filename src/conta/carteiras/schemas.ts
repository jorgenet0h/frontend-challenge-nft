import { z } from 'zod'
import { networkSchema } from '@/domain/schemas'

/** Carteira. `ens` é só a parte antes de ".eth"; "Tipo de carteira" é a seção (principal/secundária). */
export const walletFormSchema = z.object({
  label: z.string().trim().min(1, 'Informe um apelido').max(30, 'Máximo de 30 caracteres'),
  address: z
    .string()
    .trim()
    .regex(/^0x[0-9a-fA-F]{40}$/, 'Endereço inválido (0x + 40 caracteres hexadecimais)'),
  network: networkSchema,
  ens: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^([a-z0-9-]+)?$/, 'Use apenas letras, números e hífen'),
  referralCode: z.string().trim().max(20, 'Máximo de 20 caracteres'),
})
export type WalletFormValues = z.infer<typeof walletFormSchema>

/** Compara endereços ignorando espaços nas pontas e caixa; vazio nunca é igual a nada. */
export function isSameWalletAddress(a: string, b: string): boolean {
  const left = a.trim().toLowerCase()
  const right = b.trim().toLowerCase()
  return left !== '' && left === right
}
