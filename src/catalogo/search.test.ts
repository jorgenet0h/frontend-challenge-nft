import { hashKey } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { listQueryKey, parseCatalogoSearch, parseSearchString, stringifySearchObject, toListQuery } from './search'

describe('parseCatalogoSearch (validateSearch da rota /)', () => {
  it('descarta page=0, sort inválido e mantém o que é válido', () => {
    expect(parseCatalogoSearch({ page: '0', sort: 'xyz', collection: 'Kurio Apes' })).toEqual({ collection: 'Kurio Apes' })
  })

  it('page não inteira, negativa ou texto vira página 1 (omitida)', () => {
    for (const page of ['1.5', '-2', 'abc', '', '1']) expect(parseCatalogoSearch({ page }).page).toBeUndefined()
    expect(parseCatalogoSearch({ page: '3' }).page).toBe(3)
    expect(parseCatalogoSearch({ page: 3 }).page).toBe(3)
  })

  it('minPrice maior que maxPrice troca os valores', () => {
    expect(parseCatalogoSearch({ minPrice: '2.50', maxPrice: '0.50' })).toMatchObject({ minPrice: '0.50', maxPrice: '2.50' })
  })

  it('preço que não é ETH válido é descartado individualmente', () => {
    expect(parseCatalogoSearch({ minPrice: 'abc', maxPrice: '1.50' })).toMatchObject({ minPrice: undefined, maxPrice: '1.50' })
    expect(parseCatalogoSearch({ minPrice: '-1' }).minPrice).toBeUndefined()
  })

  it('pageSize não é parâmetro de URL (ignorado)', () => {
    const parsed = parseCatalogoSearch({ pageSize: '48' })
    expect('pageSize' in parsed).toBe(false)
    expect(toListQuery(parsed).pageSize).toBe(12)
  })

  it('valores padrão são omitidos', () => {
    expect(parseCatalogoSearch({ tab: 'all', sort: 'recent', availability: 'all', page: '1' })).toEqual({})
    expect(parseCatalogoSearch({ tab: 'trending', sort: 'name', availability: 'available' })).toMatchObject({
      tab: 'trending',
      sort: 'name',
      availability: 'available',
    })
  })

  it('q é aparado e vazio vira ausente', () => {
    expect(parseCatalogoSearch({ q: '  ape  ' }).q).toBe('ape')
    expect(parseCatalogoSearch({ q: '   ' }).q).toBeUndefined()
  })

  it('serialização mantém "1.50" e usa "+" para espaços', () => {
    expect(stringifySearchObject({ collection: 'Kurio Apes', maxPrice: '1.50', page: undefined })).toBe('?collection=Kurio+Apes&maxPrice=1.50')
    expect(parseSearchString('?maxPrice=1.50&q=123')).toEqual({ maxPrice: '1.50', q: '123' })
    expect(stringifySearchObject({})).toBe('')
  })
})

describe('chave de cache normalizada', () => {
  it('{} e os padrões explícitos geram a mesma chave', () => {
    const explicit = parseCatalogoSearch({ tab: 'all', sort: 'recent', availability: 'all', page: '1', pageSize: '12' })
    expect(hashKey(listQueryKey({}))).toBe(hashKey(listQueryKey(explicit)))
    expect(toListQuery({})).toMatchObject({ page: 1, pageSize: 12, tab: 'all', sort: 'recent', availability: 'all' })
  })

  it('parâmetros diferentes geram chaves diferentes', () => {
    expect(hashKey(listQueryKey({ q: 'ape' }))).not.toBe(hashKey(listQueryKey({ q: 'nomad' })))
    expect(hashKey(listQueryKey({ page: 2 }))).not.toBe(hashKey(listQueryKey({})))
  })
})
