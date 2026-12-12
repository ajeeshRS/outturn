import type { PoolInfo, TokenSnapshot, TradeInfo } from "@/lib/market/types"

import { roundTrip } from "./roundtrip"

export interface TradeStats {
  count: number
  spanMs: number
  medianUsd: number
  p90Usd: number
  maxUsd: number
  buyVolumeUsd: number
  sellVolumeUsd: number
  buyCount: number
  sellCount: number
}

export function tradeStats(trades: TradeInfo[]): TradeStats | null {
  if (trades.length === 0) return null
  const sizes = trades.map((t) => t.volumeUsd).sort((a, b) => a - b)
  let buyVolumeUsd = 0
  let sellVolumeUsd = 0
  let buyCount = 0
  for (const t of trades) {
    if (t.side === "buy") {
      buyVolumeUsd += t.volumeUsd
      buyCount++
    } else {
      sellVolumeUsd += t.volumeUsd
    }
  }
  return {
    count: trades.length,
    spanMs: trades[trades.length - 1].ts - trades[0].ts,
    medianUsd: quantile(sizes, 0.5),
    p90Usd: quantile(sizes, 0.9),
    maxUsd: sizes[sizes.length - 1],
    buyVolumeUsd,
    sellVolumeUsd,
    buyCount,
    sellCount: trades.length - buyCount,
  }
}

/** Share of recent trades smaller than `sizeUsd` (0–1). */
export function sizePercentile(trades: TradeInfo[], sizeUsd: number): number {
  if (trades.length === 0) return 0
  let below = 0
  for (const t of trades) if (t.volumeUsd < sizeUsd) below++
  return below / trades.length
}

export interface ObservedSpread {
  /** Typical gap between buy and sell fills close in time — a realised round trip. */
  pct: number
  pairs: number
  medianSizeUsd: number
  windowSec: number
  /** Share of pairs where the buy filled above the sell. Low values mean arbitrage-driven flow. */
  positiveShare: number
}

/**
 * Organic flow pays the spread, so most buys fill above nearby sells. When
 * arbitrage dominates, buys land when the pool is cheap and sells when it is
 * rich, and the gap no longer measures cost.
 */
export function isConclusive(observed: ObservedSpread): boolean {
  return observed.pct > 0 && observed.positiveShare >= 0.6
}

/**
 * Pairs each sell with the nearest buy within `windowSec` and takes the median
 * log gap between their execution prices. Because fills include swap fees and
 * impact, the gap is the round-trip cost real traders paid at typical size.
 */
export function observedSpread(trades: TradeInfo[], windowSec = 300, minPairs = 5): ObservedSpread | null {
  const buys = trades.filter((t) => t.side === "buy")
  if (buys.length === 0) return null
  const gaps: number[] = []
  const sizes: number[] = []
  let j = 0
  for (const sell of trades) {
    if (sell.side !== "sell") continue
    while (j + 1 < buys.length && buys[j + 1].ts <= sell.ts) j++
    const candidates = [buys[j], buys[j + 1]].filter(Boolean)
    let best: TradeInfo | null = null
    for (const b of candidates) {
      const dt = Math.abs(b.ts - sell.ts)
      if (dt <= windowSec * 1000 && (!best || dt < Math.abs(best.ts - sell.ts))) best = b
    }
    if (!best) continue
    gaps.push(Math.log(best.priceUsd / sell.priceUsd))
    sizes.push((best.volumeUsd + sell.volumeUsd) / 2)
  }
  if (gaps.length < minPairs) return null
  gaps.sort((a, b) => a - b)
  sizes.sort((a, b) => a - b)
  const positive = gaps.filter((g) => g > 0).length
  return {
    pct: Math.exp(quantile(gaps, 0.5)) - 1,
    pairs: gaps.length,
    medianSizeUsd: quantile(sizes, 0.5),
    windowSec,
    positiveShare: positive / gaps.length,
  }
}

/** What the model predicts for the same pool, size and conditions as the observed fills. */
export function modelSpreadForPool(pool: PoolInfo, sizeUsd: number): number {
  const depth = pool.reserveUsd / 2
  return roundTrip(sizeUsd, {
    depthUsd: depth,
    exitDepthUsd: depth,
    lpFeeRate: pool.feeBps / 10_000,
    platformFeeRate: 0,
    networkFeeUsd: 0,
  }).totalPct
}

/**
 * The swap fee (bps) at which the model reproduces the observed round trip in
 * this pool at the observed size. Absorbs both fee-tier and concentrated-
 * liquidity effects at typical size.
 */
export function impliedFeeBps(pool: PoolInfo, observed: ObservedSpread): number {
  let lo = 0
  let hi = 500
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (modelSpreadForPool({ ...pool, feeBps: mid }, observed.medianSizeUsd) < observed.pct) lo = mid
    else hi = mid
  }
  return Math.max(1, Math.round(lo * 10) / 10)
}

export type Agreement = "agrees" | "conservative" | "optimistic" | "inconclusive"

export function compareModel(observed: ObservedSpread, modelPct: number): Agreement {
  if (!isConclusive(observed)) return "inconclusive"
  const observedPct = observed.pct
  const tolerance = Math.max(0.0015, modelPct * 0.35)
  if (Math.abs(observedPct - modelPct) <= tolerance) return "agrees"
  return observedPct < modelPct ? "conservative" : "optimistic"
}

/* ------------------------------------------------------------------ */
/* Exit-depth signals                                                  */
/* ------------------------------------------------------------------ */

export interface ExitSignal {
  id: string
  label: string
  detail: string
  fired: boolean
}

const DAY_MS = 86_400_000

export function exitSignals(
  snapshot: TokenSnapshot,
  primary: PoolInfo | null,
  stats: TradeStats | null,
): ExitSignal[] {
  const { token } = snapshot
  const signals: ExitSignal[] = []

  const ageDays = primary?.createdAt ? (snapshot.fetchedAt - Date.parse(primary.createdAt)) / DAY_MS : null
  signals.push({
    id: "young-pool",
    label: "Young pool",
    detail:
      ageDays === null
        ? "Pool age unknown"
        : ageDays < 1
          ? `Main pool is ${Math.max(1, Math.round(ageDays * 24))}h old`
          : `Main pool is ${Math.round(ageDays)} days old`,
    fired: ageDays !== null && ageDays < 7,
  })

  const sellRatio = stats && stats.count >= 20 && stats.buyVolumeUsd > 0 ? stats.sellVolumeUsd / stats.buyVolumeUsd : null
  signals.push({
    id: "sell-pressure",
    label: "Sell pressure",
    detail:
      sellRatio === null
        ? "Not enough recent trades"
        : sellRatio >= 1
          ? `Sells ${sellRatio.toFixed(2)}× buys by volume`
          : `Buys ${(1 / sellRatio).toFixed(2)}× sells by volume`,
    fired: sellRatio !== null && sellRatio > 1.25,
  })

  const change = primary?.priceChange24hPct ?? null
  signals.push({
    id: "drawdown",
    label: "24h drawdown",
    detail: change === null ? "No 24h change" : `${change >= 0 ? "+" : ""}${change.toFixed(1)}% in 24h`,
    fired: change !== null && change < -15,
  })

  const cap = token.marketCapUsd ?? token.fdvUsd
  const depthToCap = cap && cap > 0 ? token.totalReserveUsd / cap : null
  signals.push({
    id: "thin-vs-cap",
    label: "Thin vs. market cap",
    detail: depthToCap === null ? "Market cap unknown" : `Liquidity is ${(depthToCap * 100).toFixed(1)}% of cap`,
    fired: depthToCap !== null && depthToCap < 0.02,
  })

  const turnover = token.totalReserveUsd > 0 ? token.volume24hUsd / token.totalReserveUsd : null
  signals.push({
    id: "hot-turnover",
    label: "Hot turnover",
    detail: turnover === null ? "No volume data" : `24h volume is ${turnover.toFixed(1)}× liquidity`,
    fired: turnover !== null && turnover > 3,
  })

  signals.push({
    id: "bonding-curve",
    label: "Bonding curve",
    detail: primary?.isBondingCurve ? "Liquidity migrates on graduation" : "Trades on a regular AMM",
    fired: Boolean(primary?.isBondingCurve),
  })

  return signals
}

export const EXIT_PRESETS = [
  { id: "same", factor: 1, label: "Same depth" },
  { id: "thinner", factor: 0.75, label: "−25% depth" },
  { id: "stressed", factor: 0.5, label: "−50% depth" },
] as const

export type ExitPresetId = (typeof EXIT_PRESETS)[number]["id"]

export function suggestedExitPreset(signals: ExitSignal[]): ExitPresetId {
  const fired = signals.filter((s) => s.fired).length
  if (fired >= 3) return "stressed"
  if (fired >= 1) return "thinner"
  return "same"
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}
