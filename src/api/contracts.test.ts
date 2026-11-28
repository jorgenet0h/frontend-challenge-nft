import { describe, expect, it } from 'vitest'
import {
  addCartItem,
  addFavorite,
  changePassword,
  createWallet,
  getCart,
  getFavorites,
  getNft,
  getNftFacets,
  getProfile,
  getQuote,
  getSession,
  getWallets,
  listNfts,
  login,
  logout,
  mergeCart,
  register,
  removeAvatar,
  removeCartItem,
  removeFavorite,
  setAvatar,
  setCoupon,
  updateCartItem,
  updateProfile,
  updateWallet,
} from './endpoints'
import { ApiError } from './errors'
import { sessionStore } from './session-store'
import { ANA, BRUNO, loginAs } from '@/test/helpers'
import { getDb } from '@/mocks/db'
import { mockControl } from '@/mocks/control'
import { SCENARIO_NAMES } from '@/mocks/scenarios'

async function apiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError)
    return e as ApiError
  }
  throw new Error('esperava falha')
}

describe('catálogo', () => {
  it('tem 48 NFTs e os 8 primeiros são os do layout, na ordem e com os preços do Figma', async () => {
    const all = await listNfts({ pageSize: 48 })
    expect(all.total).toBe(48)
    expect(all.items.slice(0, 8).map((n) => `${n.name} #${String(n.number).padStart(3, '0')} ${n.priceEth}`)).toEqual([
      'Emerald Ape #042 1.19',
      'Sage Nomad #009 1.69',
      'Neon Vessel #552 1.99',
      'Cosmic Bloom #118 1.29',
      'Violet Nomad #314 1.39',
      'Ivory Baron #088 1.79',
      'Golden Beat #207 0.99',
      'Golden Signal #160 0.39',
    ])
    expect(all.items[2]!.oldPriceEth).toBe('2.29')
    expect(all.items[0]!.collection).toBe('Kurio Apes')
    expect(all.items[0]!.attributes).toEqual(['Óculos', 'Esmeralda', 'Raro'])
    expect(all.items[0]!.editions.map((e) => e.label)).toEqual(['1/1', '1/10', '1/50'])
    expect(all.items.every((n) => n.maxPerOrder >= 10)).toBe(true)
    expect(all.items.some((n) => n.editions.some((e) => e.available === 0))).toBe(true)
  })

  it('pagina em 4 páginas e ecoa os parâmetros recebidos', async () => {
    const page = await listNfts({ page: 2, sort: 'price-asc', q: 'nomad' })
    expect(page.query).toMatchObject({ page: 2, sort: 'price-asc', q: 'nomad', pageSize: 12 })
    const first = await listNfts({})
    expect(first.totalPages).toBe(4)
    expect(first.items).toHaveLength(12)
  })

  it('combina busca, coleção, faixa de preço e ordenação', async () => {
    const r = await listNfts({ collection: 'Nomads', maxPrice: '1.50' })
    expect(r.items.length).toBeGreaterThan(0)
    expect(r.items.every((n) => n.collection === 'Nomads' && Number(n.priceEth) <= 1.5)).toBe(true)
    const sorted = await listNfts({ sort: 'price-desc', pageSize: 48 })
    const prices = sorted.items.map((n) => Number(n.priceEth))
    expect(prices).toEqual([...prices].sort((a, b) => b - a))
  })

  it('devolve detalhe, facets e 404 para NFT inexistente', async () => {
    expect((await getNft('nft-001')).name).toBe('Emerald Ape')
    expect((await getNftFacets()).collections).toContain('Kurio Apes')
    expect(await apiError(getNft('nft-999'))).toMatchObject({ code: 'NFT_NOT_FOUND', status: 404 })
  })

  it('valida parâmetros com erro de campo', async () => {
    const e = await apiError(listNfts({ page: 0 }))
    expect(e.code).toBe('VALIDATION_ERROR')
    expect(e.fields).toHaveProperty('page')
  })
})

describe('sessão e conta', () => {
  it('cadastra, consulta a sessão, faz logout e loga de novo', async () => {
    const s = await register({ name: 'Carla Dias', email: 'carla@example.com', password: 'Senha@789' })
    sessionStore.setSession(s.token, s.user)
    expect((await getSession()).user.email).toBe('carla@example.com')
    await logout()
    sessionStore.clear()
    expect((await login({ email: 'carla@example.com', password: 'Senha@789' })).user.id).toBe(s.user.id)
  })

  it('devolve conflito de cadastro com erro de campo e valida campos', async () => {
    const e = await apiError(register({ name: 'Outra Ana', email: 'ANA@example.com', password: 'Senha@123' }))
    expect(e).toMatchObject({ code: 'EMAIL_TAKEN', status: 409 })
    expect(e.fields?.email).toBeTruthy()
    const v = await apiError(register({ name: 'X', email: 'nao-e-email', password: '123' }))
    expect(v.code).toBe('VALIDATION_ERROR')
    expect(Object.keys(v.fields ?? {})).toEqual(expect.arrayContaining(['name', 'email', 'password']))
  })

  it('rejeita credenciais erradas', async () => {
    expect(await apiError(login({ email: ANA.email, password: 'errada123' }))).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      status: 401,
    })
  })

  it('não guarda senha em claro', () => {
    const json = JSON.stringify(getDb().users)
    expect(json).not.toContain('Senha@123')
    expect(json).not.toContain('Senha@456')
    expect(getDb().users[0]!.passwordHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('interceptor: SESSION_INVALID limpa a sessão; SESSION_EXPIRED guarda o motivo', async () => {
    sessionStore.setSession('tok_falso', {
      id: 'x',
      email: 'x',
      name: 'x',
      displayName: 'x',
      username: 'x',
      ensName: null,
      avatarUrl: null,
    })
    expect((await apiError(getFavorites())).code).toBe('SESSION_INVALID')
    expect(sessionStore.getState()).toMatchObject({ status: 'expired', token: null, reason: 'SESSION_INVALID' })

    await loginAs(ANA)
    mockControl.expireSession()
    expect((await apiError(getFavorites())).code).toBe('SESSION_EXPIRED')
    expect(sessionStore.getState()).toMatchObject({ status: 'expired', reason: 'SESSION_EXPIRED' })
  })

  it('exige autenticação nos recursos privados', async () => {
    expect((await apiError(getFavorites())).code).toBe('SESSION_INVALID')
  })
})

describe('favoritos', () => {
  it('ana começa com 2 favoritos; adiciona e remove de forma idempotente', async () => {
    await loginAs(ANA)
    expect((await getFavorites()).nftIds).toEqual(['nft-001', 'nft-003'])
    expect((await addFavorite('nft-005')).nftIds).toContain('nft-005')
    expect((await addFavorite('nft-005')).nftIds.filter((i) => i === 'nft-005')).toHaveLength(1)
    expect((await removeFavorite('nft-001')).nftIds).not.toContain('nft-001')
    expect((await apiError(addFavorite('nft-999'))).code).toBe('NFT_NOT_FOUND')
  })
})

describe('carrinho e cotação', () => {
  it('adiciona, altera, remove e respeita estoque e limite por pedido', async () => {
    await loginAs(ANA)
    await addCartItem({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 })
    const c = await addCartItem({ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 1 })
    expect(c.items).toEqual([{ nftId: 'nft-001', editionId: 'ed-1-10', quantity: 3 }])
    expect((await updateCartItem('nft-001', 'ed-1-10', 9)).items[0]!.quantity).toBe(9)
    expect((await apiError(updateCartItem('nft-001', 'ed-1-10', 11))).code).toBe('AVAILABILITY_CONFLICT')
    expect(
      (await apiError(addCartItem({ nftId: 'nft-001', editionId: 'ed-1-1', quantity: 2 }))).code,
    ).toBe('AVAILABILITY_CONFLICT')
    expect((await removeCartItem('nft-001', 'ed-1-10')).items).toEqual([])
    expect(await getCart()).toEqual({ items: [], couponCode: null })
  })

  it('faz merge do carrinho de visitante', async () => {
    await loginAs(BRUNO)
    await addCartItem({ nftId: 'nft-002', editionId: 'ed-1-10', quantity: 1 })
    const merged = await mergeCart([
      { nftId: 'nft-002', editionId: 'ed-1-10', quantity: 2 },
      { nftId: 'nft-001', editionId: 'ed-1-50', quantity: 1 },
    ])
    expect(merged.items).toContainEqual({ nftId: 'nft-002', editionId: 'ed-1-10', quantity: 3 })
    expect(merged.items).toHaveLength(2)
  })

  it('cupons: válidos, inválido e expirado', async () => {
    await loginAs(ANA)
    expect((await setCoupon('welcome10')).couponCode).toBe('WELCOME10')
    expect((await setCoupon('SAVE005')).couponCode).toBe('SAVE005')
    expect(await apiError(setCoupon('NOPE'))).toMatchObject({ code: 'COUPON_INVALID', status: 422 })
    expect(await apiError(setCoupon('SUMMER20'))).toMatchObject({ code: 'COUPON_EXPIRED', status: 422 })
  })

  it('cotação: soma em wei, taxa 0.016, cupons e quoteId determinístico', async () => {
    const items = [
      { nftId: 'nft-001', editionId: 'ed-1-10', quantity: 2 }, // 2 x 1.19 = 2.38
      { nftId: 'nft-002', editionId: 'ed-1-50', quantity: 1 }, // 1.69
    ]
    const a = await getQuote({ items, network: 'ethereum' })
    const b = await getQuote({ items, network: 'ethereum' })
    expect(a.subtotalEth).toBe('4.07')
    expect(a.networkFeeEth).toBe('0.016')
    expect(a.totalEth).toBe('4.086')
    expect(a.quoteId).toBe(b.quoteId)
    expect(a.valid).toBe(true)

    const pct = await getQuote({ items, network: 'ethereum', couponCode: 'WELCOME10' })
    expect(pct.discountEth).toBe('0.407')
    expect(pct.totalEth).toBe('3.679')
    const fixed = await getQuote({ items, network: 'ethereum', couponCode: 'SAVE005' })
    expect(fixed.discountEth).toBe('0.05')
    expect(fixed.totalEth).toBe('4.036')
    expect(new Set([a.quoteId, pct.quoteId, fixed.quoteId]).size).toBe(3)
    expect((await getQuote({ items, network: 'polygon' })).quoteId).not.toBe(a.quoteId)
    expect(
      (await apiError(getQuote({ items, couponCode: 'SUMMER20', network: 'ethereum' }))).code,
    ).toBe('COUPON_EXPIRED')
  })

  it('cotação sinaliza edição esgotada', async () => {
    const soldOut = getDb().nfts.find((n) => n.editions.some((e) => e.available === 0))!
    const edition = soldOut.editions.find((e) => e.available === 0)!
    const bad = await getQuote({
      items: [{ nftId: soldOut.id, editionId: edition.id, quantity: 1 }],
      network: 'ethereum',
    })
    expect(bad.valid).toBe(false)
    expect(bad.items[0]!.issue).toBe('SOLD_OUT')
  })
})

describe('perfil e carteiras', () => {
  it('edita perfil, valida campos e conflita username', async () => {
    await loginAs(ANA)
    const p = await updateProfile({ displayName: 'Aninha', ensName: 'aninha.eth' })
    expect(p).toMatchObject({ displayName: 'Aninha', ensName: 'aninha.eth', username: 'ana_souza' })
    expect((await getProfile()).displayName).toBe('Aninha')
    expect(await apiError(updateProfile({ username: 'bruno_lima' }))).toMatchObject({
      code: 'USERNAME_TAKEN',
      status: 409,
    })
    expect((await apiError(updateProfile({ ensName: 'semsufixo' }))).fields).toHaveProperty('ensName')
  })

  it('avatar: valida formato e tamanho, aceita e remove', async () => {
    await loginAs(ANA)
    const png = 'data:image/png;base64,iVBORw0KGgo='
    expect((await setAvatar({ dataUrl: png })).avatarUrl).toBe(png)
    expect((await removeAvatar()).avatarUrl).toBeNull()
    expect((await apiError(setAvatar({ dataUrl: 'data:image/gif;base64,R0lGOD==' }))).fields).toHaveProperty('avatar')
    const big = `data:image/png;base64,${'A'.repeat(800_000)}`
    expect((await apiError(setAvatar({ dataUrl: big }))).fields?.avatar).toMatch(/512 KB/)
  })

  it('troca de senha: exige a atual e permite novo login', async () => {
    await loginAs(ANA)
    expect(
      (await apiError(changePassword({ currentPassword: 'x', newPassword: 'Nova@1234' }))).fields,
    ).toHaveProperty('currentPassword')
    await changePassword({ currentPassword: ANA.password, newPassword: 'Nova@1234' })
    sessionStore.clear()
    expect((await apiError(login(ANA))).code).toBe('INVALID_CREDENTIALS')
    expect((await login({ email: ANA.email, password: 'Nova@1234' })).user.id).toBe('user_ana')
  })

  it('carteiras: ana tem 1 principal; bruno nenhuma; regras de slot e duplicidade', async () => {
    await loginAs(ANA)
    const list = (await getWallets()).wallets
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ kind: 'primary', label: 'Carteira principal', ensName: 'ana.eth' })
    const addr = '0x1111111111111111111111111111111111111111'
    expect((await apiError(createWallet({ label: 'Outra', address: addr, kind: 'primary' }))).code).toBe(
      'WALLET_SLOT_TAKEN',
    )
    expect(
      (await apiError(createWallet({ label: 'Ruim', address: '0x123', kind: 'secondary' }))).fields,
    ).toHaveProperty('address')
    const second = await createWallet({ label: 'Cofre', address: addr, kind: 'secondary' })
    expect(second.kind).toBe('secondary')
    expect((await updateWallet(second.id, { label: 'Cofre frio' })).label).toBe('Cofre frio')
    expect(
      (await apiError(updateWallet(second.id, { address: list[0]!.address }))).code,
    ).toBe('WALLET_EXISTS')

    sessionStore.clear()
    await loginAs(BRUNO)
    expect((await getWallets()).wallets).toEqual([])
  })
})

describe('cenários', () => {
  it('existem 14 cenários nomeados', () => {
    expect(SCENARIO_NAMES).toHaveLength(14)
  })
})
