import { describe, expect, it } from 'vitest'
import { isSameWalletAddress } from './schemas'

const A = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F'

describe('T002: isSameWalletAddress', () => {
  it('endereços idênticos são iguais', () => {
    expect(isSameWalletAddress(A, A)).toBe(true)
  })

  it('ignora maiúsculas/minúsculas', () => {
    expect(isSameWalletAddress(A, A.toLowerCase())).toBe(true)
  })

  it('ignora espaços nas pontas', () => {
    expect(isSameWalletAddress(`  ${A}\n`, A)).toBe(true)
  })

  it('endereços diferentes não são iguais', () => {
    expect(isSameWalletAddress(A, '0x2222222222222222222222222222222222222222')).toBe(false)
  })

  it('vazio nunca é igual, nem a outro vazio', () => {
    expect(isSameWalletAddress('', '')).toBe(false)
    expect(isSameWalletAddress('   ', A)).toBe(false)
    expect(isSameWalletAddress(A, '')).toBe(false)
  })
})
