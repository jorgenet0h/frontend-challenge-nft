// 14 cenários determinísticos. A latência depende só do nome do cenário e do índice da requisição.
export const SCENARIO_NAMES = [
  'default',
  'empty',
  'slow',
  'variable-latency',
  'out-of-order',
  'offline',
  'server-error',
  'flaky',
  'session-expired',
  'register-conflict',
  'price-changed-on-checkout',
  'sold-out-on-checkout',
  'order-timeout',
  'payment-declined',
] as const

export type ScenarioName = (typeof SCENARIO_NAMES)[number]

export function isScenarioName(value: unknown): value is ScenarioName {
  return typeof value === 'string' && (SCENARIO_NAMES as readonly string[]).includes(value)
}

export interface ScenarioConfig {
  description: string
  latency: 'default' | 'slow' | 'variable' | 'out-of-order'
  /** Toda requisição falha na rede. */
  offline?: boolean
  /** Toda requisição (exceto auth) responde 500. */
  serverError?: boolean
  /** Requisições de índice 0, 3, 6... (exceto auth) respondem 503. */
  flaky?: boolean
  /** A primeira requisição autenticada responde SESSION_EXPIRED. */
  sessionExpiresOnce?: boolean
  /** Todo cadastro responde 409 EMAIL_TAKEN. */
  registerConflict?: boolean
  /** O primeiro pedido encontra o preço alterado (QUOTE_CHANGED). */
  priceChangeOnOrder?: boolean
  /** O primeiro pedido encontra a edição esgotada (AVAILABILITY_CONFLICT). */
  soldOutOnOrder?: boolean
  /** A primeira tentativa de pedido é criada mas a resposta nunca chega (timeout). */
  orderTimeout?: boolean
  /** A liquidação resulta em recusa. */
  paymentDeclined?: boolean
}

export const SCENARIOS: Record<ScenarioName, ScenarioConfig> = {
  default: { description: 'Sucesso com latência baixa fixa', latency: 'default' },
  empty: { description: 'Catálogo vazio', latency: 'default' },
  slow: { description: 'Todas as respostas levam cerca de 2,5 s', latency: 'slow' },
  'variable-latency': { description: 'Latência variável (100 ms a 1,8 s), reproduzível', latency: 'variable' },
  'out-of-order': {
    description: 'Listagens alternam lenta/rápida: respostas chegam fora de ordem',
    latency: 'out-of-order',
  },
  offline: { description: 'Sem conexão: toda requisição falha na rede', latency: 'default', offline: true },
  'server-error': { description: 'HTTP 500 em tudo, exceto autenticação', latency: 'default', serverError: true },
  flaky: { description: 'Uma em cada três requisições falha com 503', latency: 'default', flaky: true },
  'session-expired': {
    description: 'A primeira requisição autenticada responde SESSION_EXPIRED',
    latency: 'default',
    sessionExpiresOnce: true,
  },
  'register-conflict': { description: 'Cadastro sempre conflita (e-mail em uso)', latency: 'default', registerConflict: true },
  'price-changed-on-checkout': {
    description: 'O preço muda ao enviar o primeiro pedido (QUOTE_CHANGED)',
    latency: 'default',
    priceChangeOnOrder: true,
  },
  'sold-out-on-checkout': {
    description: 'A edição esgota ao enviar o primeiro pedido (AVAILABILITY_CONFLICT)',
    latency: 'default',
    soldOutOnOrder: true,
  },
  'order-timeout': {
    description: 'O pedido é criado mas a resposta nunca chega; o retry com a mesma chave recupera',
    latency: 'default',
    orderTimeout: true,
  },
  'payment-declined': { description: 'O pagamento é recusado na liquidação', latency: 'default', paymentDeclined: true },
}

// ---------- PRNG semeado ----------
export function seedFromString(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Latência base (ms, antes da escala) de uma requisição. */
export function latencyFor(name: ScenarioName, index: number, isCatalogList: boolean): number {
  const config = SCENARIOS[name]
  switch (config.latency) {
    case 'slow':
      return 2500
    case 'variable': {
      const rnd = mulberry32(seedFromString(`${name}:${index}`))()
      return Math.round(100 + rnd * 1700)
    }
    case 'out-of-order':
      if (isCatalogList) return index % 2 === 0 ? 1200 : 80
      return 100
    default:
      return 120
  }
}
