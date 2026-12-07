import { describe, expect, it } from 'vitest'
import { authUrl, currentPath, sanitizeRedirect } from './safe-redirect'

describe('sanitizeRedirect', () => {
  it('aceita caminhos internos', () => {
    expect(sanitizeRedirect('/checkout')).toBe('/checkout')
    expect(sanitizeRedirect('/nft/nft-001?x=1#a')).toBe('/nft/nft-001?x=1#a')
  })

  it.each(['//evil.com', 'https://evil.com', 'javascript:alert(1)', '/\\evil.com', 'evil.com', '', '/a\nb', '///evil.com'])(
    'rejeita %j',
    (value) => {
      expect(sanitizeRedirect(value)).toBeUndefined()
    },
  )

  it('rejeita valores que não são texto', () => {
    expect(sanitizeRedirect(undefined)).toBeUndefined()
    expect(sanitizeRedirect(42)).toBeUndefined()
  })

  it('remove auth/redirect do destino para evitar laço', () => {
    expect(sanitizeRedirect('/cart?auth=login&redirect=%2Fx&q=1')).toBe('/cart?q=1')
  })
})

describe('urls do modal', () => {
  it('currentPath ignora os parâmetros do modal e mantém os demais', () => {
    expect(currentPath({ pathname: '/', searchStr: '?q=ape&auth=login&redirect=%2Fcheckout' })).toBe('/?q=ape')
  })

  it('authUrl usa o contexto atual como redirect e preserva o redirect existente', () => {
    expect(authUrl({ pathname: '/checkout', searchStr: '' }, 'login')).toBe('/checkout?auth=login&redirect=%2Fcheckout')
    expect(authUrl({ pathname: '/', searchStr: '?auth=login&redirect=%2Fprofile' }, 'register')).toBe(
      '/?auth=register&redirect=%2Fprofile',
    )
  })
})
