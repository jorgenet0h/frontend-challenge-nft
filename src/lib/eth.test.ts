import { describe, expect, it } from 'vitest'
import {
  ethAdd,
  ethCompare,
  ethMul,
  ethPercent,
  ethSub,
  formatEth,
  parseEth,
  percentBps,
  subWei,
  sumWei,
} from './eth'

describe('eth', () => {
  it('converte para wei e de volta sem perder precisão', () => {
    expect(parseEth('1.19')).toBe(1_190_000_000_000_000_000n)
    expect(parseEth('0.000000000000000001')).toBe(1n)
    expect(formatEth(parseEth('26.846'))).toBe('26.846')
    expect(formatEth(parseEth('1.2'))).toBe('1.20')
    expect(formatEth(0n)).toBe('0.00')
  })

  it('rejeita formatos inválidos', () => {
    for (const v of ['', '1,5', '-1', '1.', '.5', '1e3', 'abc', '1.0000000000000000001']) {
      expect(() => parseEth(v)).toThrow(RangeError)
    }
  })

  it('soma sem erro de ponto flutuante (0.1 + 0.2)', () => {
    expect(ethAdd('0.1', '0.2')).toBe('0.30')
    expect(ethAdd('26.83', '0.016')).toBe('26.846')
  })

  it('multiplica por inteiro e rejeita fração', () => {
    expect(ethMul('1.19', 3)).toBe('3.57')
    expect(() => ethMul('1.19', 1.5)).toThrow(RangeError)
    expect(() => ethMul('1.19', -1)).toThrow(RangeError)
  })

  it('calcula percentual em pontos-base arredondando para baixo', () => {
    expect(ethPercent('10', 1000)).toBe('1.00')
    expect(percentBps(1n, 1000)).toBe(0n)
    expect(() => percentBps(1n, 1.5)).toThrow(RangeError)
  })

  it('subtrai sem ficar negativo e compara', () => {
    expect(ethSub('1', '0.25')).toBe('0.75')
    expect(subWei(1n, 5n)).toBe(0n)
    expect(ethCompare('1.10', '1.1')).toBe(0)
    expect(ethCompare('0.9', '1.1')).toBe(-1)
    expect(sumWei([1n, 2n, 3n])).toBe(6n)
  })
})
