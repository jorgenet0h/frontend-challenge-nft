// Instância ÚNICA do servidor MSW dos testes: importada pelo setup e pelos testes.
import { setupServer } from 'msw/node'
import { handlers } from '@/mocks/handlers'

export const server = setupServer(...handlers)
