import axios from 'axios'
import { errorBodySchema } from '@/domain/schemas'

export class ApiError extends Error {
  /** NETWORK_ERROR, TIMEOUT ou o código devolvido pela API. */
  code: string
  status: number | null
  fields: Record<string, string> | undefined
  details: unknown

  constructor(
    code: string,
    message: string,
    extra: { status?: number | null; fields?: Record<string, string>; details?: unknown } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = extra.status ?? null
    this.fields = extra.fields
    this.details = extra.details
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

export function isSessionError(error: unknown): boolean {
  return isApiError(error) && (error.code === 'SESSION_EXPIRED' || error.code === 'SESSION_INVALID')
}

/** Converte qualquer falha do Axios em ApiError. Cancelamentos (AbortSignal) passam intactos. */
export function normalizeError(error: unknown): unknown {
  if (isApiError(error) || axios.isCancel(error)) return error
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const parsed = errorBodySchema.safeParse(error.response.data)
      if (parsed.success) {
        const { code, message, fields, details } = parsed.data.error
        return new ApiError(code, message, { status: error.response.status, fields, details })
      }
      return new ApiError('SERVER_ERROR', 'Resposta inesperada do servidor', { status: error.response.status })
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('TIMEOUT', 'A requisição demorou demais para responder')
    }
    return new ApiError('NETWORK_ERROR', 'Não foi possível conectar ao servidor')
  }
  return error
}
