"use client"

import { ChevronDown, SlidersHorizontal, Sparkles } from "lucide-react"
import { cn } from "cn"
import type * as React from "react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { EXIT_PRESETS, type ExitPresetId } from "@/lib/model/evidence"
import type { RouteMode } from "@/lib/model/roundtrip"

export const PLATFORM_FEES = [
  { bps: 0, label: "0%", hint: "Direct / aggregator" },
  { bps: 50, label: "0.5%", hint: "Some front-ends" },
  { bps: 100, label: "1%", hint: "Telegram bots" },
]

export const NETWORK_FEES = [
  { sol: 0.0001, label: "Low" },
  { sol: 0.0005, label: "Normal" },
  { sol: 0.002, label: "Turbo" },
]

export interface AssumptionState {
  route: RouteMode
  exitPreset: ExitPresetId | "auto"
  platformFeeBps: number
  networkFeeSol: number
  calibrate: boolean
}

export function Assumptions({
  value,
  onChange,
  suggestedExit,
  eligiblePools,
  open,
  onOpenChange,
}: {
  value: AssumptionState
  onChange: (next: AssumptionState) => void
  suggestedExit: ExitPresetId
  eligiblePools: number
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const suggestedLabel = EXIT_PRESETS.find((p) => p.id === suggestedExit)?.label ?? ""
  const summary = [
    value.route === "routed" ? `Routed ×${eligiblePools}` : "Best pool",
    value.exitPreset === "auto" ? `Exit ${suggestedLabel} (auto)` : `Exit ${EXIT_PRESETS.find((p) => p.id === value.exitPreset)?.label}`,
    `Platform ${PLATFORM_FEES.find((f) => f.bps === value.platformFeeBps)?.label ?? `${value.platformFeeBps / 100}%`}`,
    ...(value.calibrate ? ["Fee from fills"] : []),
  ].join(" · ")

  return (
    <Collapsible open={open} onOpenChange={onOpenChange} className="rounded-lg border border-border">
      <CollapsibleTrigger className="group/assume flex w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 py-3 text-left outline-none transition-colors duration-(--duration-fast) hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/60">
        <SlidersHorizontal aria-hidden className="size-4 shrink-0 text-primary" strokeWidth={1.75} />
        <span className="min-w-0 flex-1">
          <span className="type-eyebrow block text-foreground">Assumptions</span>
          <span className="type-data mt-0.5 block truncate text-[0.75rem] text-muted-foreground">{summary}</span>
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-base) ease-(--ease-out-strong) group-data-panel-open/assume:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-(--duration-base) ease-(--ease-out-strong) data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0">
        <div className="flex flex-col gap-5 border-t border-border px-3.5 pt-4 pb-4">
          <Field label="Routing" hint="An aggregator splits across pools; depth adds up.">
            <Segmented
              value={value.route}
              onChange={(route) => onChange({ ...value, route })}
              options={[
                { value: "routed", label: `Routed (${eligiblePools})` },
                { value: "best", label: "Best pool" },
              ]}
            />
          </Field>
          <Field label="Exit depth" hint="Liquidity when you sell, relative to now.">
            <Segmented
              value={value.exitPreset}
              onChange={(exitPreset) => onChange({ ...value, exitPreset })}
              options={[
                {
                  value: "auto",
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <Sparkles aria-hidden className="size-3" /> Auto
                    </span>
                  ),
                },
                ...EXIT_PRESETS.map((p) => ({ value: p.id, label: p.id === "same" ? "Same" : p.label.replace(" depth", "") })),
              ]}
            />
          </Field>
          <Field label="Platform fee / side" hint="Front-end or bot fee on top of swap fees.">
            <Segmented
              value={String(value.platformFeeBps)}
              onChange={(v) => onChange({ ...value, platformFeeBps: Number(v) })}
              options={PLATFORM_FEES.map((f) => ({ value: String(f.bps), label: f.label }))}
            />
          </Field>
          <Field
            label="Priority fee / tx"
            hint={`Base + priority fee, paid on entry and exit: ${NETWORK_FEES.map((f) => f.sol).join(" / ")} SOL.`}
          >
            <Segmented
              value={String(value.networkFeeSol)}
              onChange={(v) => onChange({ ...value, networkFeeSol: Number(v) })}
              options={NETWORK_FEES.map((f) => ({ value: String(f.sol), label: f.label }))}
            />
          </Field>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <span className="type-micro text-foreground">{label}</span>
        <span className="type-body-sm text-[0.75rem] text-muted-foreground">{hint}</span>
      </div>
      {children}
    </div>
  )
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (v: T) => void
  options: Array<{ value: T; label: React.ReactNode }>
}) {
  return (
    <div role="radiogroup" className="flex flex-wrap gap-1 rounded-md bg-foreground/[0.04] p-1">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "type-button h-7 flex-1 cursor-pointer rounded-sm px-2 whitespace-nowrap transition-[background-color,color] duration-(--duration-fast) ease-(--ease-out) outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
              active ? "bg-lime text-ink" : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
