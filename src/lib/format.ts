const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
})

const usdWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

const usdCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatUsd(value: number, mode: "auto" | "compact" | "whole" | "cents" = "auto"): string {
  if (!Number.isFinite(value)) return "—"
  if (mode === "compact") return usdCompact.format(value)
  if (mode === "whole") return usdWhole.format(value)
  if (mode === "cents") return usdCents.format(value)
  const abs = Math.abs(value)
  if (abs >= 100_000) return usdCompact.format(value)
  if (abs >= 100) return usdWhole.format(value)
  return usdCents.format(value)
}

export function formatPrice(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—"
  if (value >= 1) return usdCents.format(value)
  const digits = Math.min(10, Math.max(2, -Math.floor(Math.log10(value)) + 3))
  return `$${value.toFixed(digits)}`
}

export function formatPct(fraction: number, digits = 2): string {
  if (!Number.isFinite(fraction)) return "—"
  return `${(fraction * 100).toFixed(digits)}%`
}

export function formatBps(bps: number): string {
  const pct = bps / 100
  return `${pct < 0.1 ? pct.toFixed(2) : pct < 1 ? pct.toFixed(2).replace(/0$/, "") : pct.toFixed(pct % 1 === 0 ? 0 : 2)}%`
}

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `${Math.max(1, minutes)}m`
  const hours = ms / 3_600_000
  return hours < 10 ? `${hours.toFixed(1)}h` : `${Math.round(hours)}h`
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`
}

/** Parses "1,250", "1.2k", "3m", "$500" into a number of dollars. */
export function parseUsdInput(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/[$,\s]/g, "")
  const match = cleaned.match(/^(\d*\.?\d+)([km]?)$/)
  if (!match) return null
  const base = Number.parseFloat(match[1])
  const mult = match[2] === "k" ? 1e3 : match[2] === "m" ? 1e6 : 1
  const value = base * mult
  return Number.isFinite(value) ? value : null
}
