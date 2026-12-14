"use client"

import { cn } from "cn"
import { useId, useState } from "react"

import { Eyebrow } from "@/components/field/primitives"
import { Slider } from "@/components/ui/slider"
import { positionUsd } from "@/lib/model/roundtrip"
import { parseUsdInput } from "@/lib/format"

export const SIZE_MIN = 1
export const SIZE_MAX = 5_000_000
const LOG_MIN = Math.log10(SIZE_MIN)
const LOG_MAX = Math.log10(SIZE_MAX)

const PRESETS = [
  { label: "$100", value: 100 },
  { label: "$1K", value: 1_000 },
  { label: "$10K", value: 10_000 },
  { label: "$100K", value: 100_000 },
]

const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })

/** Snap slider output to round numbers so the input never shows $3,981. */
function snap(value: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const step = magnitude / (value / magnitude < 2 ? 20 : 10)
  return Math.max(SIZE_MIN, positionUsd(Math.round(value / step) * step))
}

export function SizeInput({
  value,
  onChange,
  onScrub,
  tokenPriceUsd,
  tokenSymbol,
  solPriceUsd,
}: {
  value: number
  onChange: (value: number) => void
  onScrub: (scrubbing: boolean) => void
  tokenPriceUsd: number | null
  tokenSymbol: string | null
  solPriceUsd: number | null
}) {
  const id = useId()
  const [draft, setDraft] = useState("")
  const [focused, setFocused] = useState(false)
  // While typing, show the raw draft; otherwise mirror the committed value.
  const display = focused ? draft : grouped.format(value)

  const commitDraft = (raw: string) => {
    const parsed = parseUsdInput(raw)
    if (parsed !== null && parsed > 0) onChange(positionUsd(parsed))
  }

  const tokens = tokenPriceUsd ? value / tokenPriceUsd : null
  const sol = solPriceUsd ? value / solPriceUsd : null
  const invalid = focused && parseUsdInput(draft) === null && draft.trim() !== ""

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id}>
        <Eyebrow>Position size</Eyebrow>
      </label>
      <div
        className={cn(
          "flex items-baseline gap-1 rounded-lg border border-border bg-foreground/[0.03] px-3.5 py-2.5 transition-[border-color,box-shadow] duration-(--duration-fast) ease-(--ease-out) focus-within:border-border-strong focus-within:ring-3 focus-within:ring-ring/40",
          invalid && "border-destructive/60",
        )}
      >
        <span aria-hidden className="type-stat-lg text-muted-foreground">
          $
        </span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={invalid || undefined}
          className="type-stat-lg w-full min-w-0 bg-transparent outline-none placeholder:text-subtle-foreground"
          value={display}
          onFocus={(e) => {
            setDraft(grouped.format(value))
            setFocused(true)
            const input = e.currentTarget
            requestAnimationFrame(() => input.select())
          }}
          onBlur={() => {
            setFocused(false)
            commitDraft(draft)
          }}
          onChange={(e) => {
            setDraft(e.target.value)
            commitDraft(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur()
          }}
        />
        <span className="type-micro shrink-0 text-subtle-foreground">USD</span>
      </div>
      <p className="type-data -mt-1 min-h-5 text-muted-foreground">
        {sol !== null ? `≈ ${sol < 10 ? sol.toFixed(2) : grouped.format(sol)} SOL` : null}
        {tokens !== null && tokenSymbol ? (
          <>
            <span aria-hidden className="mx-2 text-subtle-foreground">
              ·
            </span>
            {tokens < 10 ? tokens.toFixed(3) : grouped.format(tokens)} {tokenSymbol.replace(/^\$/, "")}
          </>
        ) : null}
      </p>

      <Slider
        aria-label="Position size (log scale)"
        min={LOG_MIN}
        max={LOG_MAX}
        step={0.005}
        value={[Math.log10(Math.min(Math.max(value, SIZE_MIN), SIZE_MAX))]}
        onValueChange={(v) => {
          onScrub(true)
          const next = Array.isArray(v) ? v[0] : v
          onChange(snap(10 ** next))
        }}
        onValueCommitted={() => onScrub(false)}
        className="py-2"
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => {
            const active = Math.abs(value - p.value) < 0.5
            return (
              <button
                key={p.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(p.value)}
                className={cn(
                  "type-button h-7 cursor-pointer rounded-sm border px-2.5 transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out) outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                  active
                    ? "border-lime bg-lime text-ink"
                    : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            )
          })}
        </div>
        <span className="type-micro hidden text-subtle-foreground sm:inline">Log scale</span>
      </div>
    </div>
  )
}
