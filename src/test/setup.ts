import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { sessionStore } from '@/api/session-store'
import { guestCart } from '@/lib/guest-cart'
import { resetDb } from '@/mocks/db'
import { clearSettleTimers, resetRuntime, setLatencyScale } from '@/mocks/runtime'
import { server } from './server'

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

beforeEach(async () => {
  localStorage.clear()
  sessionStore.clear()
  guestCart.reload()
  resetRuntime('default')
  setLatencyScale(0)
  await resetDb('default')
})

afterEach(() => {
  cleanup()
  clearSettleTimers()
  server.resetHandlers()
})

afterAll(() => server.close())
