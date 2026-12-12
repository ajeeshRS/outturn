/**
 * Round-trip cost model.
 *
 * Depth model: each pool is treated as a constant-product (x·y = k) curve
 * whose quote side holds half the pool's TVL. Buying with `s` USD against
 * quote depth `y` returns tokens worth s·y/(y+s) at the pre-trade mid price,
 * so the value lost to impact is s²/(y+s).
 *
 * "Later" exit: between entry and exit, arbitrage pulls the pool back to the
 * market price, so the exit pays impact again against the depth that exists
 * then (`exitDepthFactor` × today's depth). Selling tokens worth `v` at mid
 * returns v·y'/(y'+v).
 *
 * Routing: an aggregator splitting across constant-product pools in
 * proportion to their depth behaves like one pool with the summed depth.
 */

export type RouteMode = "routed" | "best"

export interface PoolInput {
  address: string
  reserveUsd: number
  feeBps: number
  eligible: boolean
}

export interface CostSettings {
  route: RouteMode
  /** Exit-time depth as a multiple of today's depth (1 = unchanged). */
  exitDepthFactor: number
  /** Aggregator / bot fee, per side, in bps. */
  platformFeeBps: number
  /** Base + priority fee per transaction, in SOL. */
  networkFeeSol: number
  /** Overrides the pools' swap fee when set. */
  lpFeeOverrideBps: number | null
}

export interface MarketParams {
  /** Quote-side depth available to the entry trade, USD. */
  depthUsd: number
  /** Quote-side depth assumed at exit, USD. */
  exitDepthUsd: number
  /** Swap (LP + protocol) fee per trade, fraction. */
  lpFeeRate: number
  /** Platform fee per side, fraction. */
  platformFeeRate: number
  /** Network fee per transaction, USD. */
  networkFeeUsd: number
}

export interface RouteLeg {
  address: string
  depthUsd: number
  share: number
  feeBps: number
}

export interface CostBreakdown {
  sizeUsd: number
  entryImpactUsd: number
  exitImpactUsd: number
  lpFeesUsd: number
  platformFeesUsd: number
  networkFeesUsd: number
  feesUsd: number
  totalUsd: number
  /** Total cost as a fraction of size. */
  totalPct: number
  entryImpactPct: number
  exitImpactPct: number
  feesPct: number
  /** Cash back after exit, net of every fee. */
  proceedsUsd: number
  /** Price move (fraction) needed for proceeds to equal the original size. */
  breakEvenMove: number
  /** Marginal price move your buy causes in the pool (fraction). */
  entryPriceMove: number
}

export function deriveParams(
  pools: PoolInput[],
  settings: CostSettings,
  solPriceUsd: number | null,
): { params: MarketParams; legs: RouteLeg[] } {
  const eligible = pools.filter((p) => p.eligible && p.reserveUsd > 0)
  const universe = eligible.length > 0 ? eligible : pools.filter((p) => p.reserveUsd > 0).slice(0, 1)
  const sorted = [...universe].sort((a, b) => b.reserveUsd - a.reserveUsd)
  const used = settings.route === "best" ? sorted.slice(0, 1) : sorted

  const totalDepth = used.reduce((sum, p) => sum + p.reserveUsd / 2, 0)
  const legs: RouteLeg[] = used.map((p) => ({
    address: p.address,
    depthUsd: p.reserveUsd / 2,
    share: totalDepth > 0 ? p.reserveUsd / 2 / totalDepth : 0,
    feeBps: p.feeBps,
  }))
  const weightedFeeBps = legs.reduce((sum, l) => sum + l.share * l.feeBps, 0)
  const feeBps = settings.lpFeeOverrideBps ?? weightedFeeBps

  return {
    params: {
      depthUsd: totalDepth,
      exitDepthUsd: totalDepth * clamp(settings.exitDepthFactor, 0.05, 2),
      lpFeeRate: feeBps / 10_000,
      platformFeeRate: settings.platformFeeBps / 10_000,
      networkFeeUsd: solPriceUsd ? settings.networkFeeSol * solPriceUsd : 0,
    },
    legs,
  }
}

export function roundTrip(sizeUsd: number, p: MarketParams): CostBreakdown {
  const size = Math.max(0, sizeUsd)
  const y = Math.max(p.depthUsd, 1e-9)
  const yExit = Math.max(p.exitDepthUsd, 1e-9)

  // Entry: platform fee, then swap fee on the input, then curve impact.
  const platformIn = size * p.platformFeeRate
  const afterPlatform = size - platformIn
  const lpIn = afterPlatform * p.lpFeeRate
  const swapIn = afterPlatform - lpIn
  const heldValue = (swapIn * y) / (y + swapIn)
  const entryImpact = swapIn - heldValue

  // Exit (after the pool has re-balanced): swap fee on tokens in, then impact.
  const lpOut = heldValue * p.lpFeeRate
  const swapOut = heldValue - lpOut
  const grossOut = (swapOut * yExit) / (yExit + swapOut)
  const exitImpact = swapOut - grossOut
  const platformOut = grossOut * p.platformFeeRate
  const netOut = grossOut - platformOut

  const network = 2 * p.networkFeeUsd
  const proceeds = netOut - network
  const total = size - proceeds

  const lpFees = lpIn + lpOut
  const platformFees = platformIn + platformOut
  const fees = lpFees + platformFees + network
  const pct = (v: number) => (size > 0 ? v / size : 0)

  return {
    sizeUsd: size,
    entryImpactUsd: entryImpact,
    exitImpactUsd: exitImpact,
    lpFeesUsd: lpFees,
    platformFeesUsd: platformFees,
    networkFeesUsd: network,
    feesUsd: fees,
    totalUsd: total,
    totalPct: pct(total),
    entryImpactPct: pct(entryImpact),
    exitImpactPct: pct(exitImpact),
    feesPct: pct(fees),
    proceedsUsd: proceeds,
    breakEvenMove: netOut > 0 ? (size + network) / netOut - 1 : Number.POSITIVE_INFINITY,
    entryPriceMove: (1 + swapIn / y) ** 2 - 1,
  }
}

export interface SizeLimit {
  /** Largest size whose round-trip cost stays at or under the target; null if none does. */
  maxSizeUsd: number | null
  /** Cheapest achievable round-trip cost and where it occurs (fixed fees make tiny sizes expensive). */
  minPct: number
  minAtUsd: number
}

const GRID_MIN = 1
const GRID_MAX = 1e10
const GRID_STEPS = 480

/** Largest size with round-trip cost ≤ `targetPct` (fractions). */
export function maxSizeUnder(targetPct: number, p: MarketParams): SizeLimit {
  const f = (s: number) => roundTrip(s, p).totalPct
  const ratio = (GRID_MAX / GRID_MIN) ** (1 / GRID_STEPS)

  let minPct = Number.POSITIVE_INFINITY
  let minAt = GRID_MIN
  let minIndex = 0
  for (let i = 0, s = GRID_MIN; i <= GRID_STEPS; i++, s *= ratio) {
    const v = f(s)
    if (v < minPct) {
      minPct = v
      minAt = s
      minIndex = i
    }
  }
  if (minPct > targetPct) return { maxSizeUsd: null, minPct, minAtUsd: minAt }

  // Walk up the increasing branch to bracket the crossing, then bisect.
  let lo = GRID_MIN * ratio ** minIndex
  let hi = lo
  for (let i = minIndex; i <= GRID_STEPS; i++) {
    hi = GRID_MIN * ratio ** i
    if (f(hi) > targetPct) break
    lo = hi
  }
  if (f(hi) <= targetPct) return { maxSizeUsd: hi, minPct, minAtUsd: minAt }
  for (let i = 0; i < 60; i++) {
    const mid = Math.sqrt(lo * hi)
    if (f(mid) <= targetPct) lo = mid
    else hi = mid
  }
  return { maxSizeUsd: lo, minPct, minAtUsd: minAt }
}

export interface CurvePoint {
  sizeUsd: number
  pct: number
}

export function costCurve(p: MarketParams, fromUsd: number, toUsd: number, steps = 72): CurvePoint[] {
  const points: CurvePoint[] = []
  const ratio = (toUsd / fromUsd) ** (1 / (steps - 1))
  for (let i = 0, s = fromUsd; i < steps; i++, s *= ratio) {
    points.push({ sizeUsd: s, pct: roundTrip(s, p).totalPct })
  }
  return points
}

/** Round down to two significant figures so a suggested size never overshoots the target. */
export function niceFloor(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  const magnitude = 10 ** (Math.floor(Math.log10(value)) - 1)
  return Math.floor(value / magnitude) * magnitude
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}
