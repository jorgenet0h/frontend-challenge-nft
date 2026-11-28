import { describe, expect, it } from 'vitest'
import { EventGate } from './event-gate'

const evt = (eventId: string, version: number, id = 'nft-1', type = 'nft') => ({
  eventId,
  version,
  resource: { type, id },
})

describe('EventGate', () => {
  it('aceita eventos novos e descarta duplicados por eventId', () => {
    const gate = new EventGate()
    expect(gate.accept(evt('e1', 2))).toBe(true)
    expect(gate.accept(evt('e1', 2))).toBe(false)
  })

  it('descarta eventos antigos ou da mesma versão (mesmo com eventId novo)', () => {
    const gate = new EventGate()
    expect(gate.accept(evt('e1', 5))).toBe(true)
    expect(gate.accept(evt('e2', 4))).toBe(false)
    expect(gate.accept(evt('e3', 5))).toBe(false)
    expect(gate.accept(evt('e4', 6))).toBe(true)
  })

  it('versões são por recurso', () => {
    const gate = new EventGate()
    expect(gate.accept(evt('e1', 5, 'nft-1'))).toBe(true)
    expect(gate.accept(evt('e2', 1, 'nft-2'))).toBe(true)
    expect(gate.accept(evt('e3', 1, 'nft-1', 'order'))).toBe(true)
  })

  it('observe registra a versão vinda do REST e nunca regride', () => {
    const gate = new EventGate()
    gate.observe('nft', 'nft-1', 7)
    expect(gate.versionOf('nft', 'nft-1')).toBe(7)
    gate.observe('nft', 'nft-1', 3)
    expect(gate.versionOf('nft', 'nft-1')).toBe(7)
    expect(gate.accept(evt('e1', 7))).toBe(false)
    expect(gate.accept(evt('e2', 8))).toBe(true)
  })

  it('reset esquece tudo', () => {
    const gate = new EventGate()
    gate.accept(evt('e1', 5))
    gate.reset()
    expect(gate.accept(evt('e1', 1))).toBe(true)
  })
})
