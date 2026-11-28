// Contratos REST e de eventos: fonte única de verdade (cliente, handlers MSW e testes).
// Valores em ETH trafegam como string decimal.
import { z } from 'zod'

export const ethString = z.string().regex(/^\d+(\.\d{1,18})?$/, 'Valor em ETH inválido')
export const networkSchema = z.enum(['ethereum', 'polygon', 'base'])
export type Network = z.infer<typeof networkSchema>

// ---------- Erros ----------
export const errorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
    details: z.unknown().optional(),
  }),
})
export type ErrorBody = z.infer<typeof errorBodySchema>

/** Códigos de erro conhecidos (o código é sempre string; esta lista documenta os usados). */
export const KNOWN_ERROR_CODES = [
  'VALIDATION_ERROR',
  'SESSION_EXPIRED',
  'SESSION_INVALID',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'NFT_NOT_FOUND',
  'ORDER_NOT_FOUND',
  'EMAIL_TAKEN',
  'USERNAME_TAKEN',
  'COUPON_INVALID',
  'COUPON_EXPIRED',
  'QUANTITY_LIMIT',
  'AVAILABILITY_CONFLICT',
  'QUOTE_CHANGED',
  'IDEMPOTENCY_CONFLICT',
  'IDEMPOTENCY_KEY_REQUIRED',
  'WALLET_REQUIRED',
  'WALLET_EXISTS',
  'WALLET_SLOT_TAKEN',
  'SERVER_ERROR',
  'TRANSIENT_ERROR',
  'NETWORK_ERROR',
  'TIMEOUT',
] as const

// ---------- Conta ----------
export const passwordSchema = z
  .string()
  .min(8, 'A senha deve ter ao menos 8 caracteres')
  .regex(/[A-Za-z]/, 'A senha deve conter letras')
  .regex(/\d/, 'A senha deve conter números')

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido'))

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  displayName: z.string(),
  username: z.string(),
  ensName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
})
export type User = z.infer<typeof userSchema>

export const sessionSchema = z.object({
  token: z.string(),
  expiresAt: z.string(),
  user: userSchema,
})
export type Session = z.infer<typeof sessionSchema>

export const sessionInfoSchema = z.object({ expiresAt: z.string(), user: userSchema })
export type SessionInfo = z.infer<typeof sessionInfoSchema>

export const registerInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome').max(80),
  email: emailSchema,
  password: passwordSchema,
})
export type RegisterInput = z.input<typeof registerInputSchema>

export const loginInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Informe a senha'),
})
export type LoginInput = z.input<typeof loginInputSchema>

// ---------- Perfil ----------
export const ensNameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9-]+\.eth$/, 'Use o formato nome.eth')

export const updateProfileInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome').max(80).optional(),
  email: emailSchema.optional(),
  displayName: z.string().trim().min(2, 'Mínimo de 2 caracteres').max(40, 'Máximo de 40 caracteres').optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, 'Use 3 a 20 letras minúsculas, números ou _')
    .optional(),
  ensName: ensNameSchema.nullable().optional(),
})
export type UpdateProfileInput = z.input<typeof updateProfileInputSchema>

export const AVATAR_MAX_BYTES = 512 * 1024
export const AVATAR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const

export const avatarInputSchema = z.object({ dataUrl: z.string().min(1, 'Selecione uma imagem') })
export type AvatarInput = z.infer<typeof avatarInputSchema>

export const changePasswordInputSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a senha atual'),
  newPassword: passwordSchema,
})
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>

// ---------- Carteiras ----------
export const walletKindSchema = z.enum(['primary', 'secondary'])
export const walletSchema = z.object({
  id: z.string(),
  label: z.string(),
  address: z.string(),
  ensName: z.string().nullable(),
  kind: walletKindSchema,
  network: networkSchema,
  referralCode: z.string().nullable(),
})
export type Wallet = z.infer<typeof walletSchema>

export const walletInputSchema = z.object({
  label: z.string().trim().min(1, 'Informe um apelido').max(30, 'Máximo de 30 caracteres'),
  address: z
    .string()
    .trim()
    .regex(/^0x[0-9a-fA-F]{40}$/, 'Endereço inválido (0x + 40 caracteres hexadecimais)'),
  ensName: ensNameSchema.nullable().optional(),
  kind: walletKindSchema,
  network: networkSchema.default('ethereum'),
  referralCode: z.string().trim().max(20).nullable().optional(),
})
export type WalletInput = z.input<typeof walletInputSchema>
export const updateWalletInputSchema = walletInputSchema.partial()
export type UpdateWalletInput = z.input<typeof updateWalletInputSchema>
export const walletsResponseSchema = z.object({ wallets: z.array(walletSchema) })

// ---------- NFTs ----------
export const editionSchema = z.object({
  id: z.string(),
  label: z.string(), // "1/1", "1/10", "1/50"
  supply: z.number().int(),
  available: z.number().int(),
})
export type Edition = z.infer<typeof editionSchema>

export const nftSchema = z.object({
  id: z.string(),
  name: z.string(),
  number: z.number().int(),
  collection: z.string(),
  category: z.string(),
  image: z.string(),
  description: z.string(),
  priceEth: ethString,
  oldPriceEth: ethString.nullable(),
  attributes: z.array(z.string()),
  editions: z.array(editionSchema),
  maxPerOrder: z.number().int(),
  version: z.number().int(),
  listedAt: z.string(),
  trending: z.boolean(),
  isNew: z.boolean(),
})
export type Nft = z.infer<typeof nftSchema>

export const nftSortSchema = z.enum(['recent', 'price-asc', 'price-desc', 'name'])
export const nftTabSchema = z.enum(['all', 'new', 'trending'])

export const nftListQuerySchema = z.object({
  q: z.string().trim().optional(),
  collection: z.string().optional(),
  category: z.string().optional(),
  minPrice: ethString.optional(),
  maxPrice: ethString.optional(),
  availability: z.enum(['all', 'available']).default('all'),
  tab: nftTabSchema.default('all'),
  sort: nftSortSchema.default('recent'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
})
export type NftListQuery = z.output<typeof nftListQuerySchema>
export type NftListParams = z.input<typeof nftListQuerySchema>

export const nftListResponseSchema = z.object({
  items: z.array(nftSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  totalPages: z.number().int(),
  /** Eco dos parâmetros recebidos: a UI descarta respostas obsoletas comparando com os atuais. */
  query: nftListQuerySchema,
})
export type NftListResponse = z.infer<typeof nftListResponseSchema>

export const nftFacetsSchema = z.object({
  collections: z.array(z.string()),
  categories: z.array(z.string()),
  minPriceEth: ethString,
  maxPriceEth: ethString,
})
export type NftFacets = z.infer<typeof nftFacetsSchema>

// ---------- Favoritos ----------
export const favoritesSchema = z.object({ nftIds: z.array(z.string()) })
export type Favorites = z.infer<typeof favoritesSchema>

// ---------- Carrinho ----------
export const cartItemSchema = z.object({
  nftId: z.string(),
  editionId: z.string(),
  quantity: z.number().int().min(1),
})
export type CartItem = z.infer<typeof cartItemSchema>

export const cartSchema = z.object({
  items: z.array(cartItemSchema),
  couponCode: z.string().nullable(),
})
export type Cart = z.infer<typeof cartSchema>

export const setCouponInputSchema = z.object({ code: z.string().trim().min(1, 'Informe o cupom') })
export const updateQuantityInputSchema = z.object({ quantity: z.number().int().min(1) })
export const mergeCartInputSchema = z.object({ items: z.array(cartItemSchema) })

// ---------- Cotação ----------
export const quoteInputSchema = z.object({
  items: z.array(cartItemSchema),
  couponCode: z.string().nullable().optional(),
  network: networkSchema.default('ethereum'),
})
export type QuoteInput = z.input<typeof quoteInputSchema>

export const quoteIssueSchema = z.enum(['SOLD_OUT', 'INSUFFICIENT_STOCK', 'LIMIT_EXCEEDED'])
export const quoteItemSchema = z.object({
  nftId: z.string(),
  editionId: z.string(),
  name: z.string(),
  editionLabel: z.string(),
  image: z.string(),
  quantity: z.number().int(),
  unitPriceEth: ethString,
  lineTotalEth: ethString,
  available: z.number().int(),
  maxPerOrder: z.number().int(),
  issue: quoteIssueSchema.nullable(),
})
export const quoteSchema = z.object({
  quoteId: z.string(),
  items: z.array(quoteItemSchema),
  subtotalEth: ethString,
  discountEth: ethString,
  couponCode: z.string().nullable(),
  network: networkSchema,
  networkFeeEth: ethString,
  totalEth: ethString,
  valid: z.boolean(),
})
export type Quote = z.infer<typeof quoteSchema>

// ---------- Pedidos ----------
export const orderStatusSchema = z.enum(['pending', 'confirmed', 'declined'])
export type OrderStatus = z.infer<typeof orderStatusSchema>

export const collectorSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome'),
  email: emailSchema,
})

export const createOrderInputSchema = z.object({
  items: z.array(cartItemSchema).min(1, 'Carrinho vazio'),
  couponCode: z.string().nullable().optional(),
  network: networkSchema,
  walletId: z.string().min(1, 'Selecione uma carteira'),
  quoteId: z.string().min(1),
  collector: collectorSchema,
})
export type CreateOrderInput = z.input<typeof createOrderInputSchema>

export const receiptSchema = z.object({
  items: z.array(
    z.object({
      nftId: z.string(),
      editionId: z.string(),
      name: z.string(),
      editionLabel: z.string(),
      image: z.string(),
      quantity: z.number().int(),
      unitPriceEth: ethString,
      lineTotalEth: ethString,
    }),
  ),
  subtotalEth: ethString,
  discountEth: ethString,
  couponCode: z.string().nullable(),
  network: networkSchema,
  networkFeeEth: ethString,
  totalEth: ethString,
  txHash: z.string(),
  explorerUrl: z.string(),
  wallet: z.object({ id: z.string(), label: z.string(), address: z.string() }),
  collector: z.object({ name: z.string(), email: z.string() }),
})
export type Receipt = z.infer<typeof receiptSchema>

export const orderSchema = z.object({
  id: z.string(),
  status: orderStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  version: z.number().int(),
  declineReason: z.string().nullable(),
  /** Snapshot imutável criado com o pedido. */
  receipt: receiptSchema,
})
export type Order = z.infer<typeof orderSchema>
export const ordersResponseSchema = z.object({ orders: z.array(orderSchema) })

// ---------- Eventos Socket.IO ----------
export const eventBaseSchema = z.object({
  eventId: z.string(),
  version: z.number().int(),
  occurredAt: z.string(),
})

export const nftUpdatedEventSchema = eventBaseSchema.extend({
  type: z.literal('nft.updated'),
  resource: z.object({ type: z.literal('nft'), id: z.string() }),
  data: z.object({
    nftId: z.string(),
    priceEth: ethString,
    oldPriceEth: ethString.nullable(),
    editions: z.array(z.object({ editionId: z.string(), available: z.number().int() })),
  }),
})
export type NftUpdatedEvent = z.infer<typeof nftUpdatedEventSchema>

export const orderUpdatedEventSchema = eventBaseSchema.extend({
  type: z.literal('order.updated'),
  userId: z.string(),
  resource: z.object({ type: z.literal('order'), id: z.string() }),
  data: z.object({
    orderId: z.string(),
    status: orderStatusSchema,
    declineReason: z.string().nullable(),
  }),
})
export type OrderUpdatedEvent = z.infer<typeof orderUpdatedEventSchema>

export const SOCKET_EVENTS = { nftUpdated: 'nft.updated', orderUpdated: 'order.updated' } as const
