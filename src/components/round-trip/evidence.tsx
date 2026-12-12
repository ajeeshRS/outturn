"use client"

import NumberFlow from "@number-flow/react"
import { ArrowRight, CircleAlert, CircleCheck, Scale, ShieldCheck, ShieldQuestion, Waves } from "lucide-react"
import { cn } from "cn"
import { useMemo } from "react"

import { Eyebrow, Panel, Tag } from "@/components/field/primitives"
import { Button } from "@/components/ui/button"
import { formatBps, formatDuration, formatPct, formatUsd } from "@/lib/format"
import type { TradeInfo } from "@/lib/market/types"
import type { Agreement, ExitSignal, ObservedSpread, TradeStats } from "@/lib/model/evidence"

const numberTiming = { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }

/* ------------------------------------------------------------------ */

export function TapeCard({
  trades,
  stats,
  percentile,
  sizeUsd,
  tradesError,
}: {
  trades: TradeInfo[]
  stats: TradeStats | null
  percentile: number
  sizeUsd: number
  tradesError: string | null
}) {
  const bins = useMemo(() => histogram(trades, sizeUsd), [trades, sizeUsd])

  return (
    <Panel className="flex flex-col gap-4 p-5">
      <Eyebrow bracket icon={Waves}>
        Size vs. tape
      </Eyebrow>
      {stats ? (
        <>
          <div className="flex flex-col gap-1">
            <span className="type-body-sm text-muted-foreground">Larger than</span>
            <span className="flex items-baseline gap-2">
              <NumberFlow
                value={percentile}
                format={{ style: "percent", maximumFractionDigits: 0 }}
                transformTiming={numberTiming}
                spinTiming={numberTiming}
                className="type-stat-lg"
              />
              <span className="type-body-sm text-muted-foreground">
                of the last {stats.count} trades
              </span>
            </span>
          </div>
          <div aria-hidden className="relative flex h-14 items-end gap-[2px] overflow-x-clip">
            {bins.bars.map((b, i) => (
              <span
                key={i}
                className="h-full flex-1 origin-bottom rounded-t-[2px] bg-foreground/20 transition-transform duration-(--duration-slow) ease-(--ease-out-strong)"
                style={{ transform: `scaleY(${Math.max(b, b > 0 ? 0.06 : 0)})` }}
              />
            ))}
            <span
              className="pointer-events-none absolute inset-x-0 -top-1 bottom-0 transition-transform duration-(--duration-slow) ease-(--ease-out-strong)"
              style={{ transform: `translateX(${Math.min(Math.max(bins.marker, 0), 1) * 100}%)` }}
            >
              <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 rounded-full bg-lime" />
            </span>
          </div>
          <div className="type-data grid grid-cols-3 gap-2 text-muted-foreground">
            <Stat label="Median" value={formatUsd(stats.medianUsd)} />
            <Stat label="Largest" value={formatUsd(stats.maxUsd)} />
            <Stat label="Window" value={formatDuration(stats.spanMs)} />
          </div>
        </>
      ) : (
        <p className="type-body-sm text-muted-foreground">
          {tradesError ? `${tradesError} Retrying on the next refresh.` : "No recent trades returned for the main pool."}
        </p>
      )}
    </Panel>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="type-micro text-subtle-foreground">{label}</span>
      <span className="text-foreground">{value}</span>
    </span>
  )
}

function histogram(trades: TradeInfo[], sizeUsd: number) {
  const BINS = 28
  if (trades.length === 0) return { bars: [], marker: 0 }
  const sizes = trades.map((t) => Math.log10(Math.max(t.volumeUsd, 0.01)))
  const lo = Math.min(...sizes, Math.log10(sizeUsd)) - 0.05
  const hi = Math.max(...sizes, Math.log10(sizeUsd)) + 0.05
  const counts = new Array<number>(BINS).fill(0)
  for (const s of sizes) counts[Math.min(BINS - 1, Math.floor(((s - lo) / (hi - lo)) * BINS))]++
  const peak = Math.max(...counts)
  return { bars: counts.map((c) => c / peak), marker: (Math.log10(sizeUsd) - lo) / (hi - lo) }
}

/* ------------------------------------------------------------------ */

const AGREEMENT_COPY: Record<Agreement, { tag: string; tone: "lime" | "sand" | "sun" | "muted"; body: string }> = {
  agrees: {
    tag: "Model agrees",
    tone: "lime",
    body: "Real fills in this pool lost about what the model predicts at the same size.",
  },
  conservative: {
    tag: "Model is conservative",
    tone: "sand",
    body: "Real fills did better than the model — liquidity is likely concentrated near the price, so treat the numbers above as an upper bound.",
  },
  optimistic: {
    tag: "Model may be optimistic",
    tone: "sun",
    body: "Real fills did worse than the model — dynamic fees or a fast-moving price. Leave extra room in your budget.",
  },
  inconclusive: {
    tag: "Inconclusive here",
    tone: "muted",
    body: "Arbitrage drives this pool: buys tend to fill when it is cheap and sells when it is rich, so the gap between them can't isolate cost. The estimate rests on depth alone.",
  },
}

export function ModelCheckCard({
  observed,
  modelPct,
  agreement,
  poolLabel,
  assumedFeeBps,
  impliedFeeBps,
  calibrated,
  onCalibrate,
  tradesError,
}: {
  observed: ObservedSpread | null
  modelPct: number | null
  agreement: Agreement | null
  poolLabel: string | null
  assumedFeeBps: number | null
  impliedFeeBps: number | null
  calibrated: boolean
  onCalibrate: (on: boolean) => void
  tradesError: string | null
}) {
  const Icon = agreement === "agrees" ? ShieldCheck : ShieldQuestion
  const canCalibrate =
    impliedFeeBps !== null &&
    assumedFeeBps !== null &&
    (agreement === "conservative" || agreement === "optimistic" || calibrated)
  const conclusive = agreement !== null && agreement !== "inconclusive"
  return (
    <Panel className="flex flex-col gap-4 p-5">
      <Eyebrow bracket icon={Scale}>
        Model vs. fills
      </Eyebrow>
      {observed && modelPct !== null && agreement ? (
        <>
          <div className="flex flex-col">
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
              <span className="type-body-sm text-muted-foreground">Real fills</span>
              <span className={cn("type-heading-1 tabular-nums", !conclusive && "text-subtle-foreground")}>
                {conclusive ? formatPct(observed.pct) : "n/a"}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 pt-2">
              <span className="type-body-sm text-muted-foreground">Model, same size</span>
              <span className="type-heading-1 tabular-nums text-muted-foreground">{formatPct(modelPct)}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Tag tone={AGREEMENT_COPY[agreement].tone} className="self-start">
              <Icon aria-hidden className="size-3" strokeWidth={2.25} />
              {AGREEMENT_COPY[agreement].tag}
            </Tag>
            <p className="type-body-sm text-muted-foreground">{AGREEMENT_COPY[agreement].body}</p>
          </div>
          {canCalibrate ? (
            <div className="flex flex-col gap-3 rounded-md border border-border p-3">
              <span className="flex flex-col gap-1">
                <span className="type-micro text-subtle-foreground">Swap fee implied by fills</span>
                <span className="type-data flex items-center gap-2">
                  <span className="text-muted-foreground">{formatBps(assumedFeeBps!)}</span>
                  <ArrowRight aria-label="becomes" className="size-3.5 text-subtle-foreground" />
                  <span className="text-foreground">{formatBps(impliedFeeBps!)}</span>
                </span>
              </span>
              <Button
                size="sm"
                variant={calibrated ? "ghost" : "outline"}
                onClick={() => onCalibrate(!calibrated)}
                aria-pressed={calibrated}
              >
                {calibrated ? "Use assumed fee" : "Calibrate to real fills"}
              </Button>
            </div>
          ) : null}
          <p className="type-data text-[0.75rem] text-subtle-foreground">
            Median buy/sell price gap across {observed.pairs} fill pairs within {observed.windowSec / 60}m, typical
            size {formatUsd(observed.medianSizeUsd)}, buy above sell in {Math.round(observed.positiveShare * 100)}%
            {poolLabel ? ` · ${poolLabel}` : ""}
          </p>
        </>
      ) : (
        <p className="type-body-sm text-muted-foreground">
          {tradesError
            ? `${tradesError} Retrying on the next refresh.`
            : "Not enough buys and sells close together in recent trades to check the model against real fills."}
        </p>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */

export function ExitOutlookCard({
  signals,
  suggestedLabel,
  usingLabel,
  isAuto,
}: {
  signals: ExitSignal[]
  suggestedLabel: string
  usingLabel: string
  isAuto: boolean
}) {
  const fired = signals.filter((s) => s.fired).length
  return (
    <Panel className="flex flex-col gap-4 p-5">
      <Eyebrow bracket icon={CircleAlert}>
        Exit outlook
      </Eyebrow>
      <div className="flex flex-col gap-1">
        <span className="type-body-sm text-muted-foreground">Suggested depth at exit</span>
        <span className="type-stat-lg">{suggestedLabel}</span>
        <span className="type-body-sm text-muted-foreground">vs. today&apos;s liquidity</span>
        <span className="type-data text-[0.75rem] text-subtle-foreground">
          {fired} of {signals.length} risk signals · using {usingLabel}
          {isAuto ? " (auto)" : " (manual)"}
        </span>
      </div>
      <ul className="flex flex-col gap-1.5">
        {signals.map((s) => (
          <li key={s.id} className="flex items-start gap-2.5">
            {s.fired ? (
              <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0 text-caution" strokeWidth={2} />
            ) : (
              <CircleCheck aria-hidden className="mt-0.5 size-3.5 shrink-0 text-subtle-foreground" strokeWidth={2} />
            )}
            <span className="type-body-sm flex flex-1 flex-wrap justify-between gap-x-2">
              <span className={cn(s.fired ? "text-foreground" : "text-muted-foreground")}>
                {s.label}
                <span className="sr-only">{s.fired ? " (flagged)" : " (clear)"}</span>
              </span>
              <span className="type-data text-[0.75rem] text-subtle-foreground">{s.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
