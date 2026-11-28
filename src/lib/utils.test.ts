import { describe, expect, it } from 'vitest'
import { cn } from './utils'

describe('cn', () => {
  it('junta classes e ignora valores falsos', () => {
    const off = false as boolean
    expect(cn('a', off && 'b', undefined, 'c')).toBe('a c')
  })
  it('resolve conflitos do Tailwind (a última vence)', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4')
  })
})
