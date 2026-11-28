import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form'
import { isApiError } from '@/api/errors'

/**
 * Aplica `ApiError.fields` nos campos conhecidos do formulário (foco no primeiro) e devolve a
 * mensagem geral quando nenhum campo recebeu o erro.
 */
export function applyApiError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  known: readonly string[],
): string {
  if (!isApiError(error)) return 'Não foi possível concluir. Tente novamente.'
  const entries = Object.entries(error.fields ?? {}).filter(([name]) => known.includes(name))
  entries.forEach(([name, message], index) => {
    setError(name as FieldPath<T>, { type: 'server', message }, { shouldFocus: index === 0 })
  })
  return entries.length > 0 ? '' : error.message
}

/** Nome ENS "nome.eth" <-> parte editável "nome" (o sufixo ".eth" é fixo na tela). */
export const ensToLabel = (ens: string | null | undefined): string => (ens ? ens.replace(/\.eth$/i, '') : '')
export const labelToEns = (label: string | undefined): string | null => {
  const clean = (label ?? '').trim().toLowerCase()
  return clean ? `${clean}.eth` : null
}
