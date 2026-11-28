// Cliente Axios único. Sem respostas fictícias aqui: elas vivem em src/mocks.
import axios from 'axios'
import { normalizeError, isSessionError } from './errors'
import { sessionStore } from './session-store'

const timeout = Number(import.meta.env.VITE_HTTP_TIMEOUT_MS) || 10_000

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = sessionStore.getToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeError(error)
    if (isSessionError(normalized) && sessionStore.getToken()) {
      const code = (normalized as { code: string }).code
      sessionStore.expire(code)
    }
    return Promise.reject(normalized)
  },
)
