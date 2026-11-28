// Ponte tipada para `window.__mock` (src/mocks/control.ts). Os testes só observam a interface e usam
// o painel de controle dos mocks para cenário, relógio de liquidação e eventos do Socket.IO simulado.
import type { Page } from '@playwright/test'

export type FailKind = 'network' | 'timeout' | number

export interface NftPatch {
  priceEth?: string
  oldPriceEth?: string | null
  editions?: Record<string, number>
}

export interface MockApi {
  getScenario(): string
  setScenario(name: string): Promise<string>
  reset(name?: string): Promise<string>
  failNext(kind: FailKind, options?: { match?: string; method?: string }): void
  expireSession(): void
  changeNft(id: string, patch: NftPatch): unknown
  emitRaw(event: string, payload: unknown, options?: { userId?: string }): number
  dropSocket(): number
  setLatencyScale(scale: number): void
  setAutoSettle(value: boolean): void
  settleOrder(id: string, outcome: 'confirmed' | 'declined'): unknown
}

type MockWindow = Window & { __mock?: MockApi }

/** Executa um método de `window.__mock` na página (a promessa é aguardada). */
export async function mock<K extends keyof MockApi>(
  page: Page,
  method: K,
  ...args: Parameters<MockApi[K]>
): Promise<Awaited<ReturnType<MockApi[K]>>> {
  return (await page.evaluate(
    async ({ method, args }) => {
      const api = (window as unknown as MockWindow).__mock
      if (!api) throw new Error('window.__mock ausente: o app não foi construído com VITE_MOCKS=on')
      const fn = api[method as keyof MockApi] as (...a: unknown[]) => unknown
      return await fn.apply(api, args)
    },
    { method: method as string, args: args as unknown[] },
  )) as Awaited<ReturnType<MockApi[K]>>
}

export async function waitForMock(page: Page): Promise<void> {
  await page.waitForFunction(() => Boolean((window as unknown as MockWindow).__mock))
}
