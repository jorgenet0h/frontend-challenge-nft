// Controle dos mocks para E2E e demonstração: exposto em window.__mock (ver browser.ts).
import { getDb, resetDb } from './db'
import { expireSessions, mutateNft, settleOrder, type NftPatch } from './engine'
import {
  failNext,
  resetRuntime,
  runtime,
  setAutoSettle,
  setLatencyScale,
  setScenario,
  type FailKind,
} from './runtime'
import { SCENARIO_NAMES, type ScenarioName } from './scenarios'
import { dropSocket, emitRaw } from './socket'

export const SCENARIO_STORAGE_KEY = 'kurio.mockscenario'

function rememberScenario(name: string) {
  try {
    localStorage.setItem(SCENARIO_STORAGE_KEY, name)
  } catch {
    /* ignora */
  }
}

export const mockControl = {
  scenarios: SCENARIO_NAMES,
  getScenario: (): ScenarioName => runtime.scenario,
  /** Troca o cenário (re-semeia o banco apenas quando a semente muda, ex.: "empty"). */
  async setScenario(name: string): Promise<ScenarioName> {
    const previous = getDb().scenario
    const next = setScenario(name)
    rememberScenario(next)
    if ((previous === 'empty') !== (next === 'empty')) await resetDb(next)
    return next
  },
  /** Restaura integralmente um cenário conhecido (dados, relógio de liquidação e falhas programadas). */
  async reset(name?: string): Promise<ScenarioName> {
    const next = resetRuntime(name ?? runtime.scenario)
    rememberScenario(next)
    await resetDb(next)
    return next
  },
  /** A próxima requisição (opcionalmente filtrada por URL/método) falha. */
  failNext: (kind: FailKind, options?: { match?: string; method?: string }) => failNext(kind, options),
  /** Expira todas as sessões: a próxima requisição autenticada recebe SESSION_EXPIRED. */
  expireSession: () => expireSessions(),
  /** Muda preço/disponibilidade de um NFT: REST e nft.updated refletem a mudança. */
  changeNft: (id: string, patch: NftPatch) => mutateNft(id, patch),
  /** Emite um evento arbitrário pelo socket (duplicados, antigos, de outro usuário). */
  emitRaw: (event: string, payload: unknown, options?: { userId?: string }) => emitRaw(event, payload, options),
  /** Derruba as conexões Socket.IO; o cliente reconecta sozinho. */
  dropSocket: () => dropSocket(),
  setLatencyScale: (scale: number) => setLatencyScale(scale),
  /** Desliga/liga a liquidação automática de pedidos (para testar o estado pendente). */
  setAutoSettle: (value: boolean) => setAutoSettle(value),
  settleOrder: (id: string, outcome: 'confirmed' | 'declined') => settleOrder(id, outcome),
}

export type MockControl = typeof mockControl

declare global {
  interface Window {
    __mock?: MockControl
  }
}
