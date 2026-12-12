export type DataSource = "coingecko-pro" | "coingecko-demo" | "geckoterminal"

export interface TokenInfo {
  address: string
  name: string
  symbol: string
  decimals: number | null
  imageUrl: string | null
  priceUsd: number
  fdvUsd: number | null
  marketCapUsd: number | null
  totalReserveUsd: number
  volume24hUsd: number
  coingeckoId: string | null
}

export type FeeSource = "pool-name" | "dex-default" | "calibrated"

export interface PoolInfo {
  address: string
  name: string
  dexId: string
  dexName: string
  /** Total value locked in the pool, both sides, USD. */
  reserveUsd: number
  /** True when the token we care about is the pool's base token. */
  tokenIsBase: boolean
  counterSymbol: string
  counterAddress: string
  /** Paired against SOL, a liquid-staked SOL, or a major stablecoin. */
  isMajorPair: boolean
  /** True for launchpad bonding curves (pump.fun, launchlab, …). */
  isBondingCurve: boolean
  feeBps: number
  feeSource: FeeSource
  volume24hUsd: number
  createdAt: string | null
  priceChange24hPct: number | null
  txns24h: { buys: number; sells: number }
  /** Whether the router would plausibly use this pool. */
  eligible: boolean
}

export interface TradeInfo {
  /** Unix ms. */
  ts: number
  /** Direction relative to the analysed token. */
  side: "buy" | "sell"
  /** Execution price of the analysed token in USD (fees included). */
  priceUsd: number
  volumeUsd: number
}

export interface TokenSnapshot {
  token: TokenInfo
  pools: PoolInfo[]
  primaryPoolAddress: string | null
  trades: TradeInfo[]
  /** Set when recent trades couldn't be fetched (e.g. rate limit). */
  tradesError: string | null
  solPriceUsd: number | null
  fetchedAt: number
  source: DataSource
}

export interface SearchResult {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  priceUsd: number | null
  reserveUsd: number
  /** Listed on CoinGecko — a useful guard against look-alike tickers. */
  listed: boolean
}

export class MarketDataError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
    this.name = "MarketDataError"
  }
}
