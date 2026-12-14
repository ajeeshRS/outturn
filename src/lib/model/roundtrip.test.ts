import { describe, expect, it } from "vitest"

import { feeFromPoolName, feeForPool } from "@/lib/market/fees"
import type { TradeInfo } from "@/lib/market/types"

import { compareModel, impliedFeeBps, modelSpreadForPool, observedSpread, sizePercentile } from "./evidence"
import { costCurve, deriveParams, maxSizeUnder, niceFloor, roundTrip, type MarketParams } from "./roundtrip"

const base: MarketParams = {
  depthUsd: 1_000_000,
  exitDepthUsd: 1_000_000,
  lpFeeRate: 0.0025,
  platformFeeRate: 0,
  networkFeeUsd: 0,
}

describe("roundTrip", () => {
  it("components sum to the total", () => {
    const r = roundTrip(25_000, { ...base, platformFeeRate: 0.01, networkFeeUsd: 0.05, exitDepthUsd: 600_000 })
    const parts = r.entryImpactUsd + r.exitImpactUsd + r.lpFeesUsd + r.platformFeesUsd + r.networkFeesUsd
    expect(parts).toBeCloseTo(r.totalUsd, 9)
    expect(r.feesUsd).toBeCloseTo(r.lpFeesUsd + r.platformFeesUsd + r.networkFeesUsd, 9)
  })

  it("is just two swap fees when the trade is tiny", () => {
    const r = roundTrip(1, base)
    expect(r.totalPct).toBeCloseTo(1 - (1 - 0.0025) ** 2, 5)
  })

  it("matches the closed form for a constant-product pool", () => {
    const s = 50_000
    const p = { ...base, lpFeeRate: 0 }
    const r = roundTrip(s, p)
    const held = (s * 1e6) / (1e6 + s)
    const back = (held * 1e6) / (1e6 + held)
    expect(r.totalUsd).toBeCloseTo(s - back, 6)
  })

  it("charges more when exit depth is thinner", () => {
    const same = roundTrip(10_000, base).totalPct
    const thin = roundTrip(10_000, { ...base, exitDepthUsd: 500_000 }).totalPct
    expect(thin).toBeGreaterThan(same)
  })

  it("break-even move recovers the original size", () => {
    const p = { ...base, networkFeeUsd: 0.1, platformFeeRate: 0.005 }
    const r = roundTrip(5_000, p)
    // Proceeds scale with price; at the break-even move we get the size back.
    const netOut = r.proceedsUsd + r.networkFeesUsd
    expect(netOut * (1 + r.breakEvenMove) - r.networkFeesUsd).toBeCloseTo(5_000, 6)
    expect(r.breakEvenMove).toBeGreaterThan(r.totalPct)
  })
})

describe("maxSizeUnder", () => {
  it("finds the boundary where cost meets the target", () => {
    const { maxSizeUsd } = maxSizeUnder(0.02, base)
    expect(maxSizeUsd).not.toBeNull()
    expect(roundTrip(maxSizeUsd!, base).totalPct).toBeLessThanOrEqual(0.02 + 1e-12)
    expect(roundTrip(maxSizeUsd! * 1.001, base).totalPct).toBeGreaterThan(0.02)
  })

  it("returns null when fees alone exceed the target", () => {
    const limit = maxSizeUnder(0.004, base)
    expect(limit.maxSizeUsd).toBeNull()
    expect(limit.minPct).toBeGreaterThan(0.004)
  })

  it("accounts for fixed network fees making tiny trades expensive", () => {
    const p = { ...base, networkFeeUsd: 0.5 }
    const limit = maxSizeUnder(0.02, p)
    expect(limit.minAtUsd).toBeGreaterThan(50)
    expect(roundTrip(10, p).totalPct).toBeGreaterThan(0.02)
  })
})

describe("deriveParams", () => {
  const pools = [
    { address: "a", reserveUsd: 2_000_000, feeBps: 25, eligible: true },
    { address: "b", reserveUsd: 1_000_000, feeBps: 100, eligible: true },
    { address: "c", reserveUsd: 9_000_000, feeBps: 30, eligible: false },
  ]
  const settings = { route: "routed" as const, exitDepthFactor: 0.75, platformFeeBps: 0, networkFeeSol: 0.001, lpFeeOverrideBps: null }

  it("sums eligible depth when routed and weights the fee by share", () => {
    const { params, legs } = deriveParams(pools, settings, 100)
    expect(params.depthUsd).toBe(1_500_000)
    expect(params.exitDepthUsd).toBe(1_125_000)
    expect(params.lpFeeRate).toBeCloseTo((25 * (2 / 3) + 100 * (1 / 3)) / 10_000, 10)
    expect(params.networkFeeUsd).toBeCloseTo(0.1)
    expect(legs.map((l) => l.address)).toEqual(["a", "b"])
  })

  it("uses only the deepest eligible pool in best-pool mode", () => {
    const { params, legs } = deriveParams(pools, { ...settings, route: "best" }, 100)
    expect(params.depthUsd).toBe(1_000_000)
    expect(legs).toHaveLength(1)
  })
})

describe("helpers", () => {
  it("niceFloor keeps two significant figures and never rounds up", () => {
    expect(niceFloor(4823)).toBe(4800)
    expect(niceFloor(487.9)).toBe(480)
    expect(niceFloor(12_345)).toBe(12_000)
  })

  it("costCurve spans the requested range", () => {
    const c = costCurve(base, 10, 1e6, 10)
    expect(c[0].sizeUsd).toBeCloseTo(10)
    expect(c[9].sizeUsd).toBeCloseTo(1e6)
    expect(c[9].pct).toBeGreaterThan(c[0].pct)
  })

  it("parses fee tiers from pool names", () => {
    expect(feeFromPoolName("$WIF / SOL 1%")).toBe(100)
    expect(feeFromPoolName("SOL / USDC 0.04%")).toBe(4)
    expect(feeFromPoolName("$WIF / SOL")).toBeNull()
    expect(feeForPool("raydium", "$WIF / SOL")).toEqual({ feeBps: 25, feeSource: "dex-default" })
    expect(feeForPool("pump-fun", "X / SOL").feeBps).toBe(100)
  })
})

describe("evidence", () => {
  const t = (s: number, side: "buy" | "sell", priceUsd: number, volumeUsd = 100): TradeInfo => ({
    ts: s * 1000,
    side,
    priceUsd,
    volumeUsd,
  })

  it("measures the buy/sell gap of nearby fills", () => {
    const trades = [
      t(0, "buy", 1.0025), t(10, "sell", 0.9975), t(20, "buy", 1.0025), t(30, "sell", 0.9975),
      t(40, "buy", 1.0025), t(50, "sell", 0.9975), t(60, "buy", 1.0025), t(70, "sell", 0.9975),
      t(80, "buy", 1.0025), t(90, "sell", 0.9975),
    ]
    const obs = observedSpread(trades)
    expect(obs?.pairs).toBe(5)
    expect(obs?.positiveShare).toBe(1)
    expect(obs?.pct).toBeCloseTo(1.0025 / 0.9975 - 1, 6)
  })

  it("flags arbitrage-driven flow as inconclusive", () => {
    // Buys fill cheap, sells fill rich: the gap is negative and says nothing about cost.
    const trades = Array.from({ length: 10 }, (_, i) => t(i * 10, i % 2 ? "sell" : "buy", i % 2 ? 1.004 : 0.996))
    const obs = observedSpread(trades)!
    expect(obs.pct).toBeLessThan(0)
    expect(compareModel(obs, 0.005)).toBe("inconclusive")
  })

  it("ignores fills too far apart", () => {
    const trades = [t(0, "buy", 1), t(10_000, "sell", 0.9)]
    expect(observedSpread(trades, 300, 1)).toBeNull()
  })

  it("ranks the size against recent trades", () => {
    const trades = [t(0, "buy", 1, 10), t(1, "buy", 1, 100), t(2, "sell", 1, 1000), t(3, "sell", 1, 5000)]
    expect(sizePercentile(trades, 500)).toBe(0.5)
  })

  it("solves for the swap fee that reproduces observed fills", () => {
    const pool = {
      address: "p", name: "X / SOL", dexId: "orca", dexName: "Orca", reserveUsd: 400_000, tokenIsBase: true,
      counterSymbol: "SOL", counterAddress: "s", isMajorPair: true, isBondingCurve: false, feeBps: 30,
      feeSource: "dex-default" as const, volume24hUsd: 0, createdAt: null, priceChange24hPct: null,
      txns24h: { buys: 0, sells: 0 }, eligible: true,
    }
    const truth = modelSpreadForPool({ ...pool, feeBps: 5 }, 50)
    const implied = impliedFeeBps(pool, { pct: truth, pairs: 40, medianSizeUsd: 50, windowSec: 300, positiveShare: 1 })
    expect(implied).toBeCloseTo(5, 0)
  })
})

describe("thin pools", () => {
  const p = { ...base, depthUsd: 950, exitDepthUsd: 475, lpFeeRate: 0.01, networkFeeUsd: 0.03 }

  it("returns the largest whole-dollar fit even below $10", () => {
    const { maxSizeUsd } = maxSizeUnder(0.05, p)
    expect(maxSizeUsd).toBe(7)
    expect(roundTrip(7, p).totalPct).toBeLessThanOrEqual(0.05)
    expect(roundTrip(8, p).totalPct).toBeGreaterThan(0.05)
  })

  it("reducing exit depth lowers proceeds and the size limit without changing entry", () => {
    const same = { ...p, exitDepthUsd: p.depthUsd }
    expect(roundTrip(100, p).entryImpactUsd).toBe(roundTrip(100, same).entryImpactUsd)
    expect(roundTrip(100, p).proceedsUsd).toBeLessThan(roundTrip(100, same).proceedsUsd)
    expect(maxSizeUnder(0.05, p).maxSizeUsd!).toBeLessThan(maxSizeUnder(0.05, same).maxSizeUsd!)
  })
})
