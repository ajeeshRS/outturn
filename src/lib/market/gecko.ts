import { cacheLife } from "next/cache"

import { feeForPool, isBondingCurveDex } from "./fees"
import {
  MarketDataError,
  type DataSource,
  type PoolInfo,
  type SearchResult,
  type TokenSnapshot,
  type TradeInfo,
} from "./types"

/**
 * CoinGecko's on-chain DEX API (a.k.a. GeckoTerminal). With an API key we
 * call the CoinGecko endpoint; without one we use the public GeckoTerminal
 * endpoint, which serves the same JSON:API payloads.
 */
function apiConfig(): { base: string; headers: Record<string, string>; source: DataSource } {
  const key = process.env.COINGECKO_API_KEY?.trim()
  const tier = (process.env.COINGECKO_API_TIER ?? "demo").toLowerCase()
  const accept = { Accept: "application/json" }
  if (key && tier === "pro") {
    return {
      base: "https://pro-api.coingecko.com/api/v3/onchain",
      headers: { ...accept, "x-cg-pro-api-key": key },
      source: "coingecko-pro",
    }
  }
  if (key) {
    return {
      base: "https://api.coingecko.com/api/v3/onchain",
      headers: { ...accept, "x-cg-demo-api-key": key },
      source: "coingecko-demo",
    }
  }
  return {
    base: "https://api.geckoterminal.com/api/v2",
    headers: { Accept: "application/json;version=20230302" },
    source: "geckoterminal",
  }
}

type FetchResult =
  | { ok: true; body: unknown }
  | { ok: false; status: number; message: string }

async function cachedGet(path: string, ttl: "live" | "search"): Promise<FetchResult> {
  "use cache"
  const { base, headers } = apiConfig()
  let res: Response
  try {
    res = await fetch(`${base}${path}`, { headers })
  } catch {
    cacheLife({ stale: 5, revalidate: 5, expire: 30 })
    return { ok: false, status: 502, message: "Could not reach CoinGecko." }
  }
  if (!res.ok) {
    cacheLife({ stale: 5, revalidate: 5, expire: 30 })
    const message =
      res.status === 429
        ? "CoinGecko rate limit hit. Try again in a minute."
        : res.status === 404
          ? "Token not found on Solana."
          : `CoinGecko returned ${res.status}.`
    return { ok: false, status: res.status, message }
  }
  cacheLife(
    ttl === "live"
      ? { stale: 15, revalidate: 20, expire: 300 }
      : { stale: 60, revalidate: 120, expire: 600 },
  )
  return { ok: true, body: await res.json() }
}

async function getJson<T>(path: string, ttl: "live" | "search" = "live"): Promise<T> {
  const result = await cachedGet(path, ttl)
  if (!result.ok) throw new MarketDataError(result.message, result.status)
  return result.body as T
}

/* ------------------------------------------------------------------ */
/* JSON:API shapes (only the fields we read)                          */
/* ------------------------------------------------------------------ */

interface Rel {
  data: { id: string; type: string } | null
}

interface ApiToken {
  id: string
  type: "token"
  attributes: {
    address: string
    name: string
    symbol: string
    decimals?: number | null
    image_url?: string | null
    coingecko_coin_id?: string | null
    price_usd?: string | null
    fdv_usd?: string | null
    market_cap_usd?: string | null
    total_reserve_in_usd?: string | null
    volume_usd?: { h24?: string | null }
  }
}

interface ApiDex {
  id: string
  type: "dex"
  attributes: { name: string }
}

interface ApiPool {
  id: string
  type: "pool"
  attributes: {
    address: string
    name: string
    reserve_in_usd?: string | null
    base_token_price_usd?: string | null
    quote_token_price_usd?: string | null
    pool_created_at?: string | null
    fdv_usd?: string | null
    market_cap_usd?: string | null
    price_change_percentage?: { h24?: string | null }
    transactions?: { h24?: { buys?: number; sells?: number } }
    volume_usd?: { h24?: string | null }
  }
  relationships: { base_token: Rel; quote_token: Rel; dex: Rel }
}

interface ApiTrade {
  attributes: {
    block_timestamp: string
    from_token_address: string
    to_token_address: string
    price_from_in_usd: string
    price_to_in_usd: string
    volume_in_usd: string
    is_anomalous?: boolean
  }
}

/* ------------------------------------------------------------------ */

export const SOL_MINT = "So11111111111111111111111111111111111111112"

const MAJOR_QUOTES: Record<string, string> = {
  [SOL_MINT]: "SOL",
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: "USDC",
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: "USDT",
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo": "PYUSD",
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: "JitoSOL",
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: "mSOL",
  jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v: "JupSOL",
  bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1: "bSOL",
}

/** Pools thinner than this are ignored by the router model. */
const MIN_ELIGIBLE_RESERVE_USD = 500

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export function isMintAddress(value: string): boolean {
  return BASE58.test(value.trim())
}

const num = (v: string | number | null | undefined): number => {
  const n = typeof v === "number" ? v : Number.parseFloat(v ?? "")
  return Number.isFinite(n) ? n : 0
}
const numOrNull = (v: string | number | null | undefined): number | null => {
  const n = typeof v === "number" ? v : Number.parseFloat(v ?? "")
  return Number.isFinite(n) ? n : null
}
const addr = (rel: Rel) => rel.data?.id.replace(/^solana_/, "") ?? ""

function normalizePool(
  pool: ApiPool,
  tokenAddress: string,
  symbols: Map<string, string>,
  dexNames: Map<string, string>,
): PoolInfo {
  const a = pool.attributes
  const base = addr(pool.relationships.base_token)
  const quote = addr(pool.relationships.quote_token)
  const tokenIsBase = base === tokenAddress
  const counterAddress = tokenIsBase ? quote : base
  const dexId = pool.relationships.dex.data?.id ?? "unknown"
  const reserveUsd = num(a.reserve_in_usd)
  const { feeBps, feeSource } = feeForPool(dexId, a.name)
  const isMajorPair = counterAddress in MAJOR_QUOTES
  const counterSymbol =
    MAJOR_QUOTES[counterAddress] ?? symbols.get(counterAddress) ?? counterAddress.slice(0, 4)
  const priceChange = numOrNull(a.price_change_percentage?.h24)

  return {
    address: a.address,
    name: a.name,
    dexId,
    dexName: dexNames.get(dexId) ?? dexId,
    reserveUsd,
    tokenIsBase,
    counterSymbol,
    counterAddress,
    isMajorPair,
    isBondingCurve: isBondingCurveDex(dexId),
    feeBps,
    feeSource,
    volume24hUsd: num(a.volume_usd?.h24),
    createdAt: a.pool_created_at ?? null,
    // GeckoTerminal reports the base token's move; flip it when we are the quote.
    priceChange24hPct:
      priceChange === null ? null : tokenIsBase ? priceChange : (1 / (1 + priceChange / 100) - 1) * 100,
    txns24h: tokenIsBase
      ? { buys: a.transactions?.h24?.buys ?? 0, sells: a.transactions?.h24?.sells ?? 0 }
      : { buys: a.transactions?.h24?.sells ?? 0, sells: a.transactions?.h24?.buys ?? 0 },
    eligible: isMajorPair && reserveUsd >= MIN_ELIGIBLE_RESERVE_USD,
  }
}

function normalizeTrades(trades: ApiTrade[], tokenAddress: string): TradeInfo[] {
  const out: TradeInfo[] = []
  for (const t of trades) {
    const a = t.attributes
    if (a.is_anomalous) continue
    const buying = a.to_token_address === tokenAddress
    const selling = a.from_token_address === tokenAddress
    if (!buying && !selling) continue
    const priceUsd = num(buying ? a.price_to_in_usd : a.price_from_in_usd)
    const volumeUsd = num(a.volume_in_usd)
    const ts = Date.parse(a.block_timestamp)
    if (!priceUsd || !volumeUsd || Number.isNaN(ts)) continue
    out.push({ ts, side: buying ? "buy" : "sell", priceUsd, volumeUsd })
  }
  return out.sort((x, y) => x.ts - y.ts)
}

export async function getTokenSnapshot(tokenAddress: string): Promise<TokenSnapshot> {
  if (!isMintAddress(tokenAddress)) {
    throw new MarketDataError("That doesn't look like a Solana mint address.", 400)
  }
  const { source } = apiConfig()

  // One call gives pools, token metadata (via include) and prices: keeps us
  // at two requests per token on the public rate limit.
  const poolsRes = await getJson<{ data: ApiPool[]; included?: Array<ApiToken | ApiDex> }>(
    `/networks/solana/tokens/${tokenAddress}/pools?page=1&include=base_token,quote_token,dex`,
  )

  const symbols = new Map<string, string>()
  const dexNames = new Map<string, string>()
  let meta: ApiToken["attributes"] | null = null
  for (const inc of poolsRes.included ?? []) {
    if (inc.type === "token") {
      symbols.set(inc.attributes.address, inc.attributes.symbol)
      if (inc.attributes.address === tokenAddress) meta = inc.attributes
    }
    if (inc.type === "dex") dexNames.set(inc.id, inc.attributes.name)
  }

  const rawPools = poolsRes.data ?? []
  if (rawPools.length === 0 || !meta) {
    throw new MarketDataError("No trading pools found for this token on Solana.", 404)
  }

  const pools = rawPools
    .map((p) => normalizePool(p, tokenAddress, symbols, dexNames))
    .filter((p) => p.reserveUsd > 0)
    .sort((x, y) => y.reserveUsd - x.reserveUsd)

  if (!pools.length) throw new MarketDataError("No positive pool reserves available for this mint.", 404)

  const primary = pools.find((p) => p.eligible) ?? pools[0] ?? null

  // Price and valuation come from the deepest pool where the token is the base asset.
  const asBase = rawPools
    .filter((p) => addr(p.relationships.base_token) === tokenAddress)
    .sort((x, y) => num(y.attributes.reserve_in_usd) - num(x.attributes.reserve_in_usd))[0]
  const asQuote = rawPools.find((p) => addr(p.relationships.quote_token) === tokenAddress)
  const priceUsd = asBase
    ? num(asBase.attributes.base_token_price_usd)
    : num(asQuote?.attributes.quote_token_price_usd)

  let trades: TradeInfo[] = []
  let tradesError: string | null = null
  if (primary) {
    try {
      const tradesRes = await getJson<{ data: ApiTrade[] }>(`/networks/solana/pools/${primary.address}/trades`)
      trades = normalizeTrades(tradesRes.data ?? [], tokenAddress)
    } catch (error) {
      // Trades are supporting evidence; the calculator still works without them.
      tradesError = error instanceof MarketDataError ? error.message : "Recent trades unavailable."
    }
  }

  let solPriceUsd: number | null = tokenAddress === SOL_MINT ? priceUsd : null
  for (const p of rawPools) {
    if (solPriceUsd) break
    if (addr(p.relationships.quote_token) === SOL_MINT) solPriceUsd = numOrNull(p.attributes.quote_token_price_usd)
    else if (addr(p.relationships.base_token) === SOL_MINT) solPriceUsd = numOrNull(p.attributes.base_token_price_usd)
  }
  if (!solPriceUsd) {
    try {
      const sol = await getJson<{ data: ApiToken }>(`/networks/solana/tokens/${SOL_MINT}`)
      solPriceUsd = numOrNull(sol.data.attributes.price_usd)
    } catch {
      solPriceUsd = null
    }
  }

  return {
    token: {
      address: tokenAddress,
      name: meta.name,
      symbol: meta.symbol,
      decimals: meta.decimals ?? null,
      imageUrl: meta.image_url && meta.image_url !== "missing.png" ? meta.image_url : null,
      priceUsd,
      fdvUsd: asBase ? numOrNull(asBase.attributes.fdv_usd) : null,
      marketCapUsd: asBase ? numOrNull(asBase.attributes.market_cap_usd) : null,
      totalReserveUsd: pools.reduce((sum, p) => sum + p.reserveUsd, 0),
      volume24hUsd: pools.reduce((sum, p) => sum + p.volume24hUsd, 0),
      coingeckoId: meta.coingecko_coin_id ?? null,
    },
    pools,
    primaryPoolAddress: primary?.address ?? null,
    trades,
    tradesError,
    solPriceUsd,
    fetchedAt: Date.now(),
    source,
  }
}

export async function searchTokens(query: string): Promise<SearchResult[]> {
  const q = query.trim()
  if (q.length < 2) return []

  if (isMintAddress(q)) {
    const res = await getJson<{ data: ApiToken }>(`/networks/solana/tokens/${q}`, "search")
    const a = res.data.attributes
    return [
      {
        address: a.address,
        symbol: a.symbol,
        name: a.name,
        imageUrl: a.image_url && a.image_url !== "missing.png" ? a.image_url : null,
        priceUsd: numOrNull(a.price_usd),
        reserveUsd: num(a.total_reserve_in_usd),
        listed: Boolean(a.coingecko_coin_id),
      },
    ]
  }

  const res = await getJson<{ data: ApiPool[]; included?: ApiToken[] }>(
    `/search/pools?query=${encodeURIComponent(q)}&network=solana&include=base_token,quote_token`,
    "search",
  )
  const tokens = new Map<string, ApiToken["attributes"]>()
  for (const inc of res.included ?? []) {
    if (inc.type === "token") tokens.set(inc.attributes.address, inc.attributes)
  }

  const byToken = new Map<string, SearchResult>()
  for (const pool of res.data ?? []) {
    const base = addr(pool.relationships.base_token)
    const quote = addr(pool.relationships.quote_token)
    // The searched asset is whichever side isn't a quote asset.
    const target = base in MAJOR_QUOTES && !(quote in MAJOR_QUOTES) ? quote : base
    const meta = tokens.get(target)
    if (!meta) continue
    const reserve = num(pool.attributes.reserve_in_usd)
    const price =
      target === base
        ? numOrNull(pool.attributes.base_token_price_usd)
        : numOrNull(pool.attributes.quote_token_price_usd)
    const existing = byToken.get(target)
    if (existing) {
      existing.reserveUsd += reserve
      continue
    }
    byToken.set(target, {
      address: target,
      symbol: meta.symbol,
      name: meta.name,
      imageUrl: meta.image_url && meta.image_url !== "missing.png" ? meta.image_url : null,
      priceUsd: price,
      reserveUsd: reserve,
      listed: Boolean(meta.coingecko_coin_id),
    })
  }
  // CoinGecko-listed tokens first, so a look-alike ticker never outranks the real one.
  return [...byToken.values()]
    .sort((a, b) => Number(b.listed) - Number(a.listed) || b.reserveUsd - a.reserveUsd)
    .slice(0, 8)
}

// Surface examples by pool reserve, without claiming the entire token is thin.
export async function thinPools() {
  const res = await getJson<{ data: ApiPool[]; included?: ApiToken[] }>(
    "/networks/solana/new_pools?include=base_token,quote_token",
    "live",
  )
  const tokens = new Map(res.included?.map(({ attributes: a }) => [a.address, a]))
  const seen = new Set<string>()
  return res.data.flatMap((pool) => {
    const base = addr(pool.relationships.base_token)
    const quote = addr(pool.relationships.quote_token)
    const address = base in MAJOR_QUOTES ? quote : base
    const counter = address === base ? quote : base
    const reserve = num(pool.attributes.reserve_in_usd)
    const token = tokens.get(address)
    if (!token || !isMintAddress(address) || address in MAJOR_QUOTES || !(counter in MAJOR_QUOTES)
      || reserve < MIN_ELIGIBLE_RESERVE_USD || reserve > 100_000 || seen.has(address)) return []
    seen.add(address)
    return [{ address, symbol: token.symbol, counter: MAJOR_QUOTES[counter], imageUrl: token.image_url === "missing.png" ? null : token.image_url, reserve }]
  })
}
