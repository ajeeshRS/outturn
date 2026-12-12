"use client"

import NumberFlow from "@number-flow/react"
import { CircleCheck, TriangleAlert } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "cn"

import { DashedRule, Eyebrow, Tag } from "@/components/field/primitives"
import { formatBps, formatPct, formatUsd } from "@/lib/format"
import type { CostBreakdown, MarketParams } from "@/lib/model/roundtrip"

const pctFormat = { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 } as const
const usdFormat = { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 } as const
const numberTiming = { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }

export function CostHero({
  breakdown,
  targetPct,
  animated,
}: {
  breakdown: CostBreakdown
  targetPct: number
  animated: boolean
}) {
  const within = breakdown.totalPct <= targetPct
  const capped = Math.min(breakdown.totalPct, 9.99)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Eyebrow bracket>Round-trip cost</Eyebrow>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={within ? "within" : "over"}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            {within ? (
              <Tag tone="lime">
                <CircleCheck aria-hidden className="size-3" strokeWidth={2.25} />
                Within {formatPct(targetPct, targetPct < 0.01 ? 2 : 1)} budget
              </Tag>
            ) : (
              <Tag tone="sun">
                <TriangleAlert aria-hidden className="size-3" strokeWidth={2.25} />
                Over {formatPct(targetPct, targetPct < 0.01 ? 2 : 1)} budget
              </Tag>
            )}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <NumberFlow
          value={capped}
          format={pctFormat}
          animated={animated}
          transformTiming={numberTiming}
          spinTiming={numberTiming}
          className={cn(
            "type-stat-xl transition-colors duration-(--duration-slow) ease-(--ease-out)",
            within ? "text-foreground" : "text-sun",
          )}
        />
        <div className="flex flex-col gap-1 pb-1.5">
          <span className="type-micro text-subtle-foreground">You give up</span>
          <NumberFlow
            value={breakdown.totalUsd}
            format={usdFormat}
            animated={animated}
            transformTiming={numberTiming}
            spinTiming={numberTiming}
            className="type-stat-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="type-body-sm text-muted-foreground">Break-even move</span>
        <DashedRule className="flex-1" />
        <span className="type-body-sm text-muted-foreground">price must rise</span>
        <NumberFlow
          value={Number.isFinite(breakdown.breakEvenMove) ? Math.min(breakdown.breakEvenMove, 99) : 99}
          format={{ ...pctFormat, signDisplay: "always" }}
          animated={animated}
          transformTiming={numberTiming}
          spinTiming={numberTiming}
          className="type-stat-sm text-primary"
        />
      </div>
    </div>
  )
}

type SegmentKey = "entry" | "fees" | "exit"

const SEGMENTS: Array<{ key: SegmentKey; label: string; color: string }> = [
  { key: "entry", label: "Entry impact", color: "var(--color-viz-entry)" },
  { key: "fees", label: "Fees", color: "var(--color-viz-fees)" },
  { key: "exit", label: "Projected exit impact", color: "var(--color-viz-exit)" },
]

/**
 * Budget bar: segments are drawn to scale against the target, so the bar
 * shows both what the cost is made of and how it sits against the budget.
 */
export function CostBreakdownView({
  breakdown,
  params,
  targetPct,
  exitLabel,
  networkFeeSol,
}: {
  breakdown: CostBreakdown
  params: MarketParams
  targetPct: number
  exitLabel: string
  networkFeeSol: number
}) {
  const values: Record<SegmentKey, { pct: number; usd: number }> = {
    entry: { pct: breakdown.entryImpactPct, usd: breakdown.entryImpactUsd },
    fees: { pct: breakdown.feesPct, usd: breakdown.feesUsd },
    exit: { pct: breakdown.exitImpactPct, usd: breakdown.exitImpactUsd },
  }
  const scale = Math.max(breakdown.totalPct, targetPct) * 1.12
  const targetX = (targetPct / scale) * 100

  const geometry = SEGMENTS.reduce<Array<(typeof SEGMENTS)[number] & { start: number; end: number }>>(
    (acc, s) => {
      const start = acc.length ? acc[acc.length - 1].end : 0
      acc.push({ ...s, start, end: start + (values[s.key].pct / scale) * 100 })
      return acc
    },
    [],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-x-clip pt-6 pb-1.5">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 transition-transform duration-(--duration-slow) ease-(--ease-out-strong)"
          style={{ transform: `translateX(${targetX}%)` }}
        >
          <span
            className={cn(
              "type-micro absolute top-0 left-0 whitespace-nowrap text-caution",
              targetX > 50 ? "-translate-x-full pr-1.5" : "pl-1.5",
            )}
          >
            Budget {formatPct(targetPct, 1)}
          </span>
          <span className="absolute top-4.5 bottom-[-0.375rem] left-0 w-px -translate-x-1/2 bg-caution" />
        </span>
        <div
          role="img"
          aria-label={`Entry impact ${formatPct(values.entry.pct)}, fees ${formatPct(values.fees.pct)}, exit impact ${formatPct(values.exit.pct)}, against a ${formatPct(targetPct, 1)} budget`}
          className="relative h-6 w-full rounded-sm bg-foreground/[0.04]"
        >
          {geometry.map((g) => (
            <span
              key={g.key}
              className="absolute inset-0 transition-[clip-path] duration-(--duration-slow) ease-(--ease-out-strong)"
              style={{
                backgroundColor: g.color,
                // 1px inset on each side leaves the 2px surface gap between segments.
                clipPath: `inset(0 calc(${100 - g.end}% + 1px) 0 calc(${g.start}% + 1px) round 4px)`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col">
        {SEGMENTS.map((s) => (
          <div key={s.key} className="border-b border-border py-2.5 first:pt-0">
            <div className="flex items-center gap-3">
              <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: s.color }} />
              <span className="type-body-sm flex-1">
                {s.label}
                {s.key === "exit" ? <span className="ml-2 text-muted-foreground">· {exitLabel}</span> : null}
              </span>
              <span className="type-data w-16 text-right">{formatPct(values[s.key].pct)}</span>
              <span className="type-data w-20 text-right text-muted-foreground">{formatUsd(values[s.key].usd, "cents")}</span>
            </div>
            {s.key === "fees" ? (
              <ul className="type-data mt-1.5 ml-5.5 flex flex-col gap-0.5 text-[0.75rem] text-muted-foreground">
                <li className="flex justify-between gap-2">
                  <span>Swap fee {formatBps(params.lpFeeRate * 10_000)} × 2</span>
                  <span>{formatUsd(breakdown.lpFeesUsd, "cents")}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span>Platform {formatBps(params.platformFeeRate * 10_000)} × 2</span>
                  <span>{formatUsd(breakdown.platformFeesUsd, "cents")}</span>
                </li>
                <li className="flex justify-between gap-2">
                  <span>Network {networkFeeSol} SOL × 2</span>
                  <span>{formatUsd(breakdown.networkFeesUsd, "cents")}</span>
                </li>
              </ul>
            ) : null}
          </div>
        ))}
        <div className="flex items-center gap-3 pt-3">
          <span aria-hidden className="size-2.5 shrink-0" />
          <span className="type-body-sm flex-1 font-medium">Round trip</span>
          <span className="type-data w-16 text-right font-medium">{formatPct(breakdown.totalPct)}</span>
          <span className="type-data w-20 text-right">{formatUsd(breakdown.totalUsd, "cents")}</span>
        </div>
      </div>
    </div>
  )
}
