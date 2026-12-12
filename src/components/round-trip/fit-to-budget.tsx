"use client"

import NumberFlow from "@number-flow/react"
import { ArrowDownRight, ArrowUpRight, Ban } from "lucide-react"
import { cn } from "cn"
import { useId, useState } from "react"

import { Eyebrow } from "@/components/field/primitives"
import { Button } from "@/components/ui/button"
import { formatPct, formatUsd } from "@/lib/format"
import { niceFloor, type SizeLimit } from "@/lib/model/roundtrip"

export const TARGETS = [0.005, 0.01, 0.02, 0.03, 0.05]

const numberTiming = { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }

export function BudgetPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const id = useId()
  const [custom, setCustom] = useState("")
  const isPreset = TARGETS.some((t) => Math.abs(t - value) < 1e-9)

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id}>
        <Eyebrow>Round-trip budget</Eyebrow>
      </label>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Round-trip budget">
        {TARGETS.map((t) => {
          const active = Math.abs(t - value) < 1e-9
          return (
            <button
              key={t}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCustom("")
                onChange(t)
              }}
              className={cn(
                "type-button h-7 cursor-pointer rounded-sm border px-2.5 transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out) outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                active
                  ? "border-lime bg-lime text-ink"
                  : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {formatPct(t, t < 0.01 ? 1 : 0)}
            </button>
          )
        })}
        <span
          className={cn(
            "flex h-7 items-center rounded-sm border pr-2 transition-colors duration-(--duration-fast)",
            !isPreset ? "border-lime" : "border-border focus-within:border-border-strong",
          )}
        >
          <input
            id={id}
            inputMode="decimal"
            placeholder="Custom"
            value={custom || (!isPreset ? (value * 100).toString() : "")}
            onChange={(e) => {
              setCustom(e.target.value)
              const v = Number.parseFloat(e.target.value)
              if (Number.isFinite(v) && v > 0 && v <= 50) onChange(v / 100)
            }}
            className="type-button h-full w-16 bg-transparent px-2 outline-none placeholder:text-subtle-foreground"
          />
          <span className="type-button text-subtle-foreground">%</span>
        </span>
      </div>
    </div>
  )
}

/**
 * One-click sizing: the largest size whose round trip stays inside the budget.
 */
export function FitToBudget({
  sizeUsd,
  targetPct,
  limit,
  onApply,
}: {
  sizeUsd: number
  targetPct: number
  limit: SizeLimit
  onApply: (size: number) => void
}) {
  const fit = limit.maxSizeUsd !== null ? niceFloor(limit.maxSizeUsd) : null
  const over = fit !== null && sizeUsd > fit
  const budget = formatPct(targetPct, targetPct < 0.01 ? 2 : 1)

  if (fit === null || fit < 1) {
    return (
      <div className="flex flex-col gap-3">
        <Eyebrow bracket icon={Ban}>
          Fit to budget
        </Eyebrow>
        <p className="type-body text-muted-foreground">
          No size gets under {budget}. Fees alone cost at least{" "}
          <span className="text-foreground">{formatPct(limit.minPct)}</span>, cheapest around{" "}
          <span className="text-foreground">{formatUsd(limit.minAtUsd, "compact")}</span>. Raise the budget or cut
          platform fees.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Eyebrow bracket>Fit to budget</Eyebrow>
      <div className="flex flex-col gap-1">
        <span className="type-body-sm text-muted-foreground">
          {over ? `Largest size that stays under ${budget}` : `You have headroom up to`}
        </span>
        <NumberFlow
          value={fit}
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0, notation: fit >= 1e6 ? "compact" : "standard" }}
          transformTiming={numberTiming}
          spinTiming={numberTiming}
          className="type-stat-lg"
        />
      </div>
      {over ? (
        <Button onClick={() => onApply(fit)} className="w-full sm:w-auto">
          Size down to {formatUsd(fit, fit >= 1e6 ? "compact" : "whole")}
          <ArrowDownRight data-icon="inline-end" strokeWidth={2.25} />
        </Button>
      ) : (
        <Button variant="outline" onClick={() => onApply(fit)} className="w-full sm:w-auto">
          Use the full {formatUsd(fit, fit >= 1e6 ? "compact" : "whole")}
          <ArrowUpRight data-icon="inline-end" strokeWidth={2.25} />
        </Button>
      )}
    </div>
  )
}
