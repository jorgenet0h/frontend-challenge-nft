// Estado de execução dos mocks: cenário ativo, escala de latência, falhas programadas
// e liquidação automática de pedidos.
import { SCENARIOS, isScenarioName, type ScenarioConfig, type ScenarioName } from './scenarios'
import { settleOrder, pendingOrderIds } from './engine'

export type FailKind = 'network' | 'timeout' | number

export interface FailSpec {
  kind: FailKind
  /** Só falha se a URL contiver este trecho. */
  match?: string
  method?: string
}

interface Runtime {
  scenario: ScenarioName
  latencyScale: number
  requestIndex: number
  failQueue: FailSpec[]
  autoSettle: boolean
  /** Ações únicas ainda armadas para o cenário ativo. */
  armed: { sessionExpiry: boolean; priceChange: boolean; soldOut: boolean; orderTimeout: boolean }
  settleTimers: Set<ReturnType<typeof setTimeout>>
}

const SETTLE_DELAY_MS = 1500

export const runtime: Runtime = {
  scenario: 'default',
  latencyScale: 1,
  requestIndex: 0,
  failQueue: [],
  autoSettle: true,
  armed: { sessionExpiry: false, priceChange: false, soldOut: false, orderTimeout: false },
  settleTimers: new Set(),
}

export function scenarioConfig(): ScenarioConfig {
  return SCENARIOS[runtime.scenario]
}

function arm() {
  const c = scenarioConfig()
  runtime.armed = {
    sessionExpiry: !!c.sessionExpiresOnce,
    priceChange: !!c.priceChangeOnOrder,
    soldOut: !!c.soldOutOnOrder,
    orderTimeout: !!c.orderTimeout,
  }
}

export function setScenario(name: string): ScenarioName {
  if (!isScenarioName(name)) throw new Error(`Cenário desconhecido: ${name}`)
  runtime.scenario = name
  runtime.requestIndex = 0
  runtime.failQueue = []
  arm()
  return name
}

export function setLatencyScale(scale: number): void {
  runtime.latencyScale = Math.max(0, scale)
}

export function setAutoSettle(value: boolean): void {
  runtime.autoSettle = value
}

export function failNext(kind: FailKind, options: { match?: string; method?: string } = {}): void {
  runtime.failQueue.push({ kind, ...options })
}

export function takeFailure(url: string, method: string): FailSpec | undefined {
  const i = runtime.failQueue.findIndex(
    (f) => (!f.match || url.includes(f.match)) && (!f.method || f.method.toUpperCase() === method.toUpperCase()),
  )
  return i >= 0 ? runtime.failQueue.splice(i, 1)[0] : undefined
}

export function nextRequestIndex(): number {
  return runtime.requestIndex++
}

export function clearSettleTimers(): void {
  for (const t of runtime.settleTimers) clearTimeout(t)
  runtime.settleTimers.clear()
}

/** Reinicia o estado de execução para um cenário (usado por reset). */
export function resetRuntime(name: string = 'default'): ScenarioName {
  clearSettleTimers()
  runtime.autoSettle = true
  return setScenario(name)
}

export function outcomeForScenario(): 'confirmed' | 'declined' {
  return scenarioConfig().paymentDeclined ? 'declined' : 'confirmed'
}

/** Agenda a liquidação de um pedido pendente (também após refresh, para pedidos persistidos). */
export function scheduleSettlement(orderId: string): void {
  if (!runtime.autoSettle) return
  const timer = setTimeout(
    () => {
      runtime.settleTimers.delete(timer)
      settleOrder(orderId, outcomeForScenario())
    },
    Math.round(SETTLE_DELAY_MS * runtime.latencyScale),
  )
  runtime.settleTimers.add(timer)
}

export function rescheduleSettlements(): void {
  for (const id of pendingOrderIds()) scheduleSettlement(id)
}
