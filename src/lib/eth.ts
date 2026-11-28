// Aritmética de ETH em wei (bigint). Sem ponto flutuante.
export const WEI_DECIMALS = 18
export const WEI_PER_ETH = 10n ** 18n

const ETH_RE = /^\d+(\.\d{1,18})?$/

export function isEthString(value: string): boolean {
  return ETH_RE.test(value)
}

/** "1.19" -> wei. Lança RangeError se o formato for inválido. */
export function parseEth(value: string): bigint {
  if (!ETH_RE.test(value)) throw new RangeError(`Valor em ETH inválido: ${value}`)
  const [whole, frac = ''] = value.split('.')
  return BigInt(whole) * WEI_PER_ETH + BigInt(frac.padEnd(WEI_DECIMALS, '0'))
}

/** wei -> string decimal com no mínimo `minDecimals` casas (zeros à direita aparados além disso). */
export function formatEth(wei: bigint, minDecimals = 2): string {
  if (wei < 0n) throw new RangeError('Valor negativo não suportado')
  const whole = wei / WEI_PER_ETH
  let frac = (wei % WEI_PER_ETH).toString().padStart(WEI_DECIMALS, '0').replace(/0+$/, '')
  frac = frac.padEnd(minDecimals, '0')
  return frac ? `${whole}.${frac}` : `${whole}`
}

export function addWei(a: bigint, b: bigint): bigint {
  return a + b
}

/** Subtração; nunca fica abaixo de zero. */
export function subWei(a: bigint, b: bigint): bigint {
  return a > b ? a - b : 0n
}

export function mulWei(a: bigint, quantity: number): bigint {
  if (!Number.isInteger(quantity) || quantity < 0) throw new RangeError('Quantidade deve ser inteira e não negativa')
  return a * BigInt(quantity)
}

/** Percentual em pontos-base (100 bps = 1%), arredondando para baixo. */
export function percentBps(a: bigint, bps: number): bigint {
  if (!Number.isInteger(bps) || bps < 0) throw new RangeError('bps deve ser inteiro e não negativo')
  return (a * BigInt(bps)) / 10_000n
}

export function sumWei(values: bigint[]): bigint {
  return values.reduce((acc, v) => acc + v, 0n)
}

export function minWei(a: bigint, b: bigint): bigint {
  return a < b ? a : b
}

// Atalhos sobre strings decimais.
export const ethAdd = (a: string, b: string) => formatEth(parseEth(a) + parseEth(b))
export const ethSub = (a: string, b: string) => formatEth(subWei(parseEth(a), parseEth(b)))
export const ethMul = (a: string, quantity: number) => formatEth(mulWei(parseEth(a), quantity))
export const ethPercent = (a: string, bps: number) => formatEth(percentBps(parseEth(a), bps))
export const ethCompare = (a: string, b: string) => {
  const x = parseEth(a)
  const y = parseEth(b)
  return x === y ? 0 : x < y ? -1 : 1
}
