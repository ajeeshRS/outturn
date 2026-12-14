import { Eyebrow, Panel } from "@/components/field/primitives"
import { formatPct, formatUsd } from "@/lib/format"
import { EXIT_PRESETS, type ExitPresetId } from "@/lib/model/evidence"
import { roundTrip, type MarketParams } from "@/lib/model/roundtrip"

export function ExitTest({ params, size, budget, selected, onSelect, warning }: {
  params: MarketParams
  size: number
  budget: number
  selected: ExitPresetId | "auto"
  onSelect: (preset: ExitPresetId | "auto") => void
  warning: string | null
}) {
  return (
    <Panel className="flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <Eyebrow bracket>Exit stress test</Eyebrow>
        <button type="button" aria-pressed={selected === "auto"} onClick={() => onSelect("auto")}
          className="type-button cursor-pointer rounded-sm px-3 py-1 text-muted-foreground hover:bg-accent aria-pressed:bg-lime aria-pressed:text-ink">
          Auto
        </button>
      </div>
      <p className="type-body-sm text-muted-foreground">
        If the price stays flat, how much of {formatUsd(size, "whole")} comes back? Pick an exit depth to recalculate your budget.
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {EXIT_PRESETS.map(({ id, label, factor }) => {
          const result = roundTrip(size, { ...params, exitDepthUsd: params.depthUsd * factor })
          const over = result.totalPct > budget
          return (
            <button type="button" key={id} aria-pressed={selected === id} onClick={() => onSelect(id)}
              className="grid cursor-pointer grid-cols-2 items-center gap-1 rounded-md border border-border p-3 text-left hover:bg-accent aria-pressed:border-lime aria-pressed:bg-lime/5 sm:grid-cols-1">
              <span className="type-body-sm text-muted-foreground">{label}</span>
              <span className="type-data text-right sm:text-left">{formatUsd(result.proceedsUsd, "cents")}</span>
              <span className={over ? "type-body-sm text-clay" : "type-body-sm text-primary"}>
                {formatPct(result.totalPct)} cost
              </span>
              <span className="type-micro text-right text-muted-foreground sm:text-left">{over ? "Over budget" : "Within budget"}</span>
            </button>
          )
        })}
      </div>
      {warning && <p className="type-body-sm text-muted-foreground">{warning}</p>}
    </Panel>
  )
}
