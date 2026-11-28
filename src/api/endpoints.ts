// Endpoints tipados: toda resposta é validada com os schemas de src/domain.
import { z } from 'zod'
import { http } from './client'
import {
  cartSchema,
  favoritesSchema,
  nftFacetsSchema,
  nftListResponseSchema,
  nftSchema,
  orderSchema,
  ordersResponseSchema,
  quoteSchema,
  sessionInfoSchema,
  sessionSchema,
  userSchema,
  walletSchema,
  walletsResponseSchema,
  type AvatarInput,
  type ChangePasswordInput,
  type CartItem,
  type CreateOrderInput,
  type LoginInput,
  type NftListParams,
  type QuoteInput,
  type RegisterInput,
  type UpdateProfileInput,
  type UpdateWalletInput,
  type WalletInput,
} from '@/domain/schemas'

export interface RequestOptions {
  signal?: AbortSignal
}

const okSchema = z.object({ ok: z.literal(true) })

// ---------- Sessão e conta ----------
export const register = (input: RegisterInput, o?: RequestOptions) =>
  http.post('/auth/register', input, o).then((r) => sessionSchema.parse(r.data))
export const login = (input: LoginInput, o?: RequestOptions) =>
  http.post('/auth/login', input, o).then((r) => sessionSchema.parse(r.data))
export const logout = (o?: RequestOptions) =>
  http.post('/auth/logout', undefined, o).then((r) => okSchema.parse(r.data))
export const getSession = (o?: RequestOptions) =>
  http.get('/auth/session', o).then((r) => sessionInfoSchema.parse(r.data))

// ---------- NFTs ----------
function cleanParams(params: NftListParams) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
}
export const listNfts = (params: NftListParams = {}, o?: RequestOptions) =>
  http.get('/nfts', { ...o, params: cleanParams(params) }).then((r) => nftListResponseSchema.parse(r.data))
export const getNftFacets = (o?: RequestOptions) =>
  http.get('/nfts/facets', o).then((r) => nftFacetsSchema.parse(r.data))
export const getNft = (id: string, o?: RequestOptions) =>
  http.get(`/nfts/${encodeURIComponent(id)}`, o).then((r) => nftSchema.parse(r.data))

// ---------- Favoritos ----------
export const getFavorites = (o?: RequestOptions) =>
  http.get('/favorites', o).then((r) => favoritesSchema.parse(r.data))
export const addFavorite = (nftId: string, o?: RequestOptions) =>
  http.put(`/favorites/${encodeURIComponent(nftId)}`, undefined, o).then((r) => favoritesSchema.parse(r.data))
export const removeFavorite = (nftId: string, o?: RequestOptions) =>
  http.delete(`/favorites/${encodeURIComponent(nftId)}`, o).then((r) => favoritesSchema.parse(r.data))

// ---------- Carrinho (servidor, por usuário) ----------
export const getCart = (o?: RequestOptions) => http.get('/cart', o).then((r) => cartSchema.parse(r.data))
export const addCartItem = (item: CartItem, o?: RequestOptions) =>
  http.post('/cart/items', item, o).then((r) => cartSchema.parse(r.data))
export const updateCartItem = (nftId: string, editionId: string, quantity: number, o?: RequestOptions) =>
  http
    .patch(`/cart/items/${encodeURIComponent(nftId)}/${encodeURIComponent(editionId)}`, { quantity }, o)
    .then((r) => cartSchema.parse(r.data))
export const removeCartItem = (nftId: string, editionId: string, o?: RequestOptions) =>
  http
    .delete(`/cart/items/${encodeURIComponent(nftId)}/${encodeURIComponent(editionId)}`, o)
    .then((r) => cartSchema.parse(r.data))
export const setCoupon = (code: string, o?: RequestOptions) =>
  http.put('/cart/coupon', { code }, o).then((r) => cartSchema.parse(r.data))
export const removeCoupon = (o?: RequestOptions) =>
  http.delete('/cart/coupon', o).then((r) => cartSchema.parse(r.data))
/** Merge do carrinho de visitante ao autenticar. */
export const mergeCart = (items: CartItem[], o?: RequestOptions) =>
  http.post('/cart/merge', { items }, o).then((r) => cartSchema.parse(r.data))

// ---------- Cotação ----------
export const getQuote = (input: QuoteInput, o?: RequestOptions) =>
  http.post('/quote', input, o).then((r) => quoteSchema.parse(r.data))

// ---------- Pedidos ----------
export const createOrder = (input: CreateOrderInput, idempotencyKey: string, o?: RequestOptions) =>
  http
    .post('/orders', input, { ...o, headers: { 'Idempotency-Key': idempotencyKey } })
    .then((r) => orderSchema.parse(r.data))
export const getOrder = (id: string, o?: RequestOptions) =>
  http.get(`/orders/${encodeURIComponent(id)}`, o).then((r) => orderSchema.parse(r.data))
export const listOrders = (o?: RequestOptions) =>
  http.get('/orders', o).then((r) => ordersResponseSchema.parse(r.data))

// ---------- Perfil ----------
export const getProfile = (o?: RequestOptions) => http.get('/profile', o).then((r) => userSchema.parse(r.data))
export const updateProfile = (input: UpdateProfileInput, o?: RequestOptions) =>
  http.patch('/profile', input, o).then((r) => userSchema.parse(r.data))
export const setAvatar = (input: AvatarInput, o?: RequestOptions) =>
  http.put('/profile/avatar', input, o).then((r) => userSchema.parse(r.data))
export const removeAvatar = (o?: RequestOptions) =>
  http.delete('/profile/avatar', o).then((r) => userSchema.parse(r.data))
export const changePassword = (input: ChangePasswordInput, o?: RequestOptions) =>
  http.put('/profile/password', input, o).then((r) => okSchema.parse(r.data))

// ---------- Carteiras ----------
export const getWallets = (o?: RequestOptions) =>
  http.get('/wallets', o).then((r) => walletsResponseSchema.parse(r.data))
export const createWallet = (input: WalletInput, o?: RequestOptions) =>
  http.post('/wallets', input, o).then((r) => walletSchema.parse(r.data))
export const updateWallet = (id: string, input: UpdateWalletInput, o?: RequestOptions) =>
  http.patch(`/wallets/${encodeURIComponent(id)}`, input, o).then((r) => walletSchema.parse(r.data))
