import type { FeeSource } from "./types"

/**
 * Swap fee per trade, in basis points, when the pool name doesn't state it.
 * These are the common/default tiers for each venue; dynamic-fee pools
 * (e.g. Meteora DLMM) can charge more during volatility.
 */
const DEX_DEFAULT_FEE_BPS: Array<[RegExp, number]> = [
  // Launchpad bonding curves
  [/^(pump-fun|raydium-launchlab|meteora-dbc|letsbonk-fun|boop-fun|moonshot|moonit|bags-fm|daos-fun|virtuals-solana|heaven|token-mill|wavebreak|memefun|clanker-solana|printr-v2|stonkfun|easya-kickstart|zora)$/, 100],
  [/^pumpswap$/, 30],
  [/^raydium(-clmm|-cp|-cpmm)?$/, 25],
  [/^orca$/, 30],
  [/^meteora(-dlmm-pro|-damm-v2|-damm)?$/, 25],
  [/^(humidifi|zerofi|hadron|manifest|jup-lend-amm)$/, 5],
  [/^(fluxbeam|saros-amm|saros-dlmm|byreal|defituna|dexlab|deepswap|metadao)$/, 30],
]

const FALLBACK_FEE_BPS = 30

const BONDING_CURVE = DEX_DEFAULT_FEE_BPS[0][0]

export function isBondingCurveDex(dexId: string): boolean {
  return BONDING_CURVE.test(dexId)
}

/** Concentrated-liquidity venues often encode the fee tier in the pool name, e.g. "WIF / SOL 1%". */
export function feeFromPoolName(name: string): number | null {
  const match = name.match(/\s(\d+(?:\.\d+)?)%\s*$/)
  if (!match) return null
  const pct = Number.parseFloat(match[1])
  if (!Number.isFinite(pct) || pct <= 0 || pct > 10) return null
  return Math.round(pct * 100 * 100) / 100
}

export function feeForPool(dexId: string, poolName: string): { feeBps: number; feeSource: FeeSource } {
  const fromName = feeFromPoolName(poolName)
  if (fromName !== null) return { feeBps: fromName, feeSource: "pool-name" }
  for (const [pattern, bps] of DEX_DEFAULT_FEE_BPS) {
    if (pattern.test(dexId)) return { feeBps: bps, feeSource: "dex-default" }
  }
  return { feeBps: FALLBACK_FEE_BPS, feeSource: "dex-default" }
}
