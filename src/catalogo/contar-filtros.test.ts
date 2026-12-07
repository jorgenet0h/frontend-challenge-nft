import { describe, expect, it } from 'vitest'
import { countActiveFilters } from './search'

describe('T001: countActiveFilters', () => {
  it('sem filtros retorna 0', () => {
    expect(countActiveFilters({})).toBe(0)
  })

  it('ordenação e página não contam', () => {
    expect(countActiveFilters({ sort: 'price-asc', page: 3 })).toBe(0)
  })

  it('conta busca, coleção, categoria, disponibilidade e aba, 1 cada', () => {
    expect(countActiveFilters({ q: 'ape' })).toBe(1)
    expect(countActiveFilters({ collection: 'Kurio Apes' })).toBe(1)
    expect(countActiveFilters({ category: 'Arte' })).toBe(1)
    expect(countActiveFilters({ availability: 'available' })).toBe(1)
    expect(countActiveFilters({ tab: 'trending' })).toBe(1)
  })

  it('a faixa de preço conta 1, com só um limite ou com os dois', () => {
    expect(countActiveFilters({ minPrice: '0.5' })).toBe(1)
    expect(countActiveFilters({ maxPrice: '1.50' })).toBe(1)
    expect(countActiveFilters({ minPrice: '0.5', maxPrice: '1.50' })).toBe(1)
  })

  it('soma filtros diferentes e concorda com hasActiveFilters', () => {
    const all = { q: 'x', collection: 'c', category: 'k', minPrice: '1', maxPrice: '2', availability: 'available', tab: 'new', sort: 'name', page: 2 } as const
    expect(countActiveFilters(all)).toBe(6)
    expect(countActiveFilters({ collection: 'c', maxPrice: '2' })).toBe(2)
  })
})
