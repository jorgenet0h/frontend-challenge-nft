// Handlers REST do MSW. Todo handler passa por um "prelude" de cenário
// (offline, latência determinística, falhas) antes da regra de negócio.
import { delay, http, HttpResponse, type PathParams } from 'msw'
import type { z } from 'zod'
import * as engine from './engine'
import {
  avatarInputSchema,
  changePasswordInputSchema,
  cartItemSchema,
  createOrderInputSchema,
  loginInputSchema,
  mergeCartInputSchema,
  nftListQuerySchema,
  quoteInputSchema,
  registerInputSchema,
  setCouponInputSchema,
  updateProfileInputSchema,
  updateQuantityInputSchema,
  updateWalletInputSchema,
  walletInputSchema,
} from '@/domain/schemas'
import { ethAdd } from '@/lib/eth'
import { latencyFor } from './scenarios'
import { runtime, nextRequestIndex, scenarioConfig, scheduleSettlement, takeFailure } from './runtime'
import { socketHandler } from './socket'
import type { DbUser } from './db'

const api = (path: string) => `*/api${path}`

function errorResponse(status: number, code: string, message: string, extra: { fields?: Record<string, string>; details?: unknown } = {}) {
  return HttpResponse.json({ error: { code, message, ...extra } }, { status })
}

function fromEngineError(e: unknown) {
  if (e instanceof engine.EngineError) {
    return errorResponse(e.status, e.code, e.message, { fields: e.fields, details: e.details })
  }
  throw e
}

function validation<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  const fields: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_'
    fields[key] ??= issue.message
  }
  throw new engine.EngineError(422, 'VALIDATION_ERROR', 'Dados inválidos', { fields })
}

function bearer(request: Request): string | null {
  const header = request.headers.get('authorization')
  return header?.startsWith('Bearer ') ? header.slice(7) : null
}

interface Ctx {
  request: Request
  params: PathParams
  user: DbUser
  token: string | null
  body: () => Promise<unknown>
}

interface RouteOptions {
  auth?: boolean
  /** Rotas de autenticação não sofrem server-error/flaky. */
  isAuth?: boolean
}

/** Prelude de cenário: devolve uma Response se a requisição deve falhar. */
async function prelude(request: Request, options: RouteOptions): Promise<Response | undefined> {
  const url = new URL(request.url)
  const index = nextRequestIndex()
  const config = scenarioConfig()
  const isCatalogList = request.method === 'GET' && url.pathname.endsWith('/api/nfts')

  const base = latencyFor(runtime.scenario, index, isCatalogList)
  const wait = Math.round(base * runtime.latencyScale)
  if (wait > 0) await delay(wait)

  const forced = takeFailure(url.pathname + url.search, request.method)
  if (forced) {
    if (forced.kind === 'network') return HttpResponse.error()
    if (forced.kind === 'timeout') {
      await delay('infinite')
      return HttpResponse.error()
    }
    return errorResponse(forced.kind, forced.kind >= 500 ? 'SERVER_ERROR' : 'REQUEST_FAILED', 'Falha simulada')
  }
  if (config.offline) return HttpResponse.error()
  if (!options.isAuth) {
    if (config.serverError) return errorResponse(500, 'SERVER_ERROR', 'Erro interno do servidor')
    if (config.flaky && index % 3 === 0) {
      return errorResponse(503, 'TRANSIENT_ERROR', 'Serviço temporariamente indisponível')
    }
  }
  if (options.auth && runtime.armed.sessionExpiry && bearer(request)) {
    runtime.armed.sessionExpiry = false
    engine.expireSessions()
  }
  return undefined
}

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'

function route(
  method: Method,
  path: string,
  options: RouteOptions,
  fn: (ctx: Ctx) => Promise<Response> | Response,
) {
  return http[method](api(path), async ({ request, params }) => {
    const early = await prelude(request, options)
    if (early) return early
    try {
      const token = bearer(request)
      const user = options.auth ? engine.authenticate(token) : (undefined as unknown as DbUser)
      return await fn({
        request,
        params,
        user,
        token,
        body: () => request.json().catch(() => ({})),
      })
    } catch (e) {
      return fromEngineError(e)
    }
  })
}

const pub: RouteOptions = {}
const priv: RouteOptions = { auth: true }
const authRoute: RouteOptions = { isAuth: true }
const authPriv: RouteOptions = { isAuth: true, auth: true }

const str = (v: string | readonly string[] | undefined) => (Array.isArray(v) ? v[0]! : (v as string))

export const restHandlers = [
  // ----- Sessão e conta -----
  route('post', '/auth/register', authRoute, async ({ body }) => {
    if (scenarioConfig().registerConflict) {
      throw new engine.EngineError(409, 'EMAIL_TAKEN', 'Este e-mail já está cadastrado', {
        fields: { email: 'Este e-mail já está cadastrado' },
      })
    }
    const input = validation(registerInputSchema, await body())
    return HttpResponse.json(await engine.register(input), { status: 201 })
  }),
  route('post', '/auth/login', authRoute, async ({ body }) => {
    const input = validation(loginInputSchema, await body())
    return HttpResponse.json(await engine.login(input))
  }),
  route('post', '/auth/logout', authPriv, ({ token }) => {
    engine.logout(token!)
    return HttpResponse.json({ ok: true })
  }),
  route('get', '/auth/session', authPriv, ({ user, token }) => HttpResponse.json(engine.sessionInfo(user, token!))),

  // ----- NFTs -----
  route('get', '/nfts/facets', pub, () => HttpResponse.json(engine.nftFacets())),
  route('get', '/nfts', pub, ({ request }) => {
    const raw = Object.fromEntries(new URL(request.url).searchParams)
    const query = validation(nftListQuerySchema, raw)
    return HttpResponse.json(engine.listNfts(query))
  }),
  route('get', '/nfts/:id', pub, ({ params }) => HttpResponse.json(engine.getNft(str(params.id)))),

  // ----- Favoritos -----
  route('get', '/favorites', priv, ({ user }) => HttpResponse.json(engine.listFavorites(user.id))),
  route('put', '/favorites/:nftId', priv, ({ user, params }) =>
    HttpResponse.json(engine.addFavorite(user.id, str(params.nftId))),
  ),
  route('delete', '/favorites/:nftId', priv, ({ user, params }) =>
    HttpResponse.json(engine.removeFavorite(user.id, str(params.nftId))),
  ),

  // ----- Carrinho -----
  route('get', '/cart', priv, ({ user }) => HttpResponse.json(engine.getCart(user.id))),
  route('post', '/cart/items', priv, async ({ user, body }) => {
    const item = validation(cartItemSchema, await body())
    return HttpResponse.json(engine.addCartItem(user.id, item), { status: 201 })
  }),
  route('patch', '/cart/items/:nftId/:editionId', priv, async ({ user, params, body }) => {
    const { quantity } = validation(updateQuantityInputSchema, await body())
    return HttpResponse.json(engine.updateCartItem(user.id, str(params.nftId), str(params.editionId), quantity))
  }),
  route('delete', '/cart/items/:nftId/:editionId', priv, ({ user, params }) =>
    HttpResponse.json(engine.removeCartItem(user.id, str(params.nftId), str(params.editionId))),
  ),
  route('put', '/cart/coupon', priv, async ({ user, body }) => {
    const { code } = validation(setCouponInputSchema, await body())
    return HttpResponse.json(engine.setCoupon(user.id, code))
  }),
  route('delete', '/cart/coupon', priv, ({ user }) => HttpResponse.json(engine.clearCoupon(user.id))),
  route('post', '/cart/merge', priv, async ({ user, body }) => {
    const { items } = validation(mergeCartInputSchema, await body())
    return HttpResponse.json(engine.mergeCart(user.id, items))
  }),

  // ----- Cotação (sem estado: serve visitante e usuário) -----
  route('post', '/quote', pub, async ({ body }) => {
    const input = validation(quoteInputSchema, await body())
    return HttpResponse.json(engine.computeQuote(input))
  }),

  // ----- Pedidos -----
  route('post', '/orders', priv, async ({ user, request, body }) => {
    const key = request.headers.get('idempotency-key')
    if (!key) {
      throw new engine.EngineError(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Cabeçalho Idempotency-Key é obrigatório')
    }
    const input = validation(createOrderInputSchema, await body())
    const config = scenarioConfig()

    // Ações únicas por cenário, executadas pela porta única de mutação.
    const first = input.items[0]
    if (first && runtime.armed.priceChange) {
      runtime.armed.priceChange = false
      const nft = engine.getNft(first.nftId)
      engine.mutateNft(nft.id, { priceEth: ethAdd(nft.priceEth, '0.10'), oldPriceEth: nft.priceEth })
    }
    if (first && runtime.armed.soldOut) {
      runtime.armed.soldOut = false
      engine.mutateNft(first.nftId, { editions: { [first.editionId]: 0 } })
    }

    const { order, replayed } = engine.createOrder(user.id, key, input)
    if (!replayed) scheduleSettlement(order.id)

    if (config.orderTimeout && runtime.armed.orderTimeout && !replayed) {
      runtime.armed.orderTimeout = false
      await delay('infinite') // o pedido existe, mas a resposta nunca chega
    }
    return HttpResponse.json(order, { status: replayed ? 200 : 201 })
  }),
  route('get', '/orders', priv, ({ user }) => HttpResponse.json({ orders: engine.listOrders(user.id) })),
  route('get', '/orders/:id', priv, ({ user, params }) =>
    HttpResponse.json(engine.getOrder(user.id, str(params.id))),
  ),

  // ----- Perfil -----
  route('get', '/profile', priv, ({ user }) => HttpResponse.json(engine.getProfile(user.id))),
  route('patch', '/profile', priv, async ({ user, body }) => {
    const input = validation(updateProfileInputSchema, await body())
    return HttpResponse.json(engine.updateProfile(user.id, input))
  }),
  route('put', '/profile/avatar', priv, async ({ user, body }) => {
    const { dataUrl } = validation(avatarInputSchema, await body())
    return HttpResponse.json(engine.setAvatar(user.id, dataUrl))
  }),
  route('delete', '/profile/avatar', priv, ({ user }) => HttpResponse.json(engine.removeAvatar(user.id))),
  route('put', '/profile/password', priv, async ({ user, body }) => {
    const input = validation(changePasswordInputSchema, await body())
    await engine.changePassword(user.id, input)
    return HttpResponse.json({ ok: true })
  }),

  // ----- Carteiras -----
  route('get', '/wallets', priv, ({ user }) => HttpResponse.json({ wallets: engine.listWallets(user.id) })),
  route('post', '/wallets', priv, async ({ user, body }) => {
    const input = validation(walletInputSchema, await body())
    return HttpResponse.json(engine.createWallet(user.id, input), { status: 201 })
  }),
  route('patch', '/wallets/:id', priv, async ({ user, params, body }) => {
    const input = validation(updateWalletInputSchema, await body())
    return HttpResponse.json(engine.updateWallet(user.id, str(params.id), input))
  }),
]


export const handlers = [...restHandlers, socketHandler]
