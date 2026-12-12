"use client"

import { ArrowUpRight, Layers } from "lucide-react"
import { cn } from "cn"

import { Eyebrow, Panel, Tag } from "@/components/field/primitives"
import { formatBps, formatUsd } from "@/lib/format"
import type { PoolInfo } from "@/lib/market/types"
import type { RouteLeg } from "@/lib/model/roundtrip"

export function PoolsTable({ pools, legs }: { pools: PoolInfo[]; legs: RouteLeg[] }) {
  const shares = new Map(legs.map((l) => [l.address, l.share]))
  // Routed pools first (by share), then the rest by depth.
  const rows = [...pools]
    .sort((a, b) => (shares.get(b.address) ?? 0) - (shares.get(a.address) ?? 0) || b.reserveUsd - a.reserveUsd)
    .slice(0, 10)

  return (
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
        <Eyebrow bracket icon={Layers}>
          Liquidity used
        </Eyebrow>
        <span className="type-micro text-subtle-foreground">
          {legs.length} of {pools.length} pools routed · SOL / stable pairs only
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse">
          <thead>
            <tr className="type-micro border-y border-border text-left text-subtle-foreground">
              <th className="px-5 py-2.5 font-medium">Pool</th>
              <th className="px-3 py-2.5 text-right font-medium">Depth (TVL)</th>
              <th className="px-3 py-2.5 text-right font-medium">Swap fee</th>
              <th className="px-3 py-2.5 text-right font-medium">24h volume</th>
              <th className="w-40 px-5 py-2.5 font-medium">Route share</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const share = shares.get(p.address) ?? 0
              const used = share > 0
              return (
                <tr
                  key={p.address}
                  className={cn(
                    "border-b border-border transition-colors duration-(--duration-fast) last:border-b-0 hover:bg-accent",
                    !used && "text-muted-foreground",
                  )}
                >
                  <td className="px-5 py-3">
                    <a
                      href={`https://www.geckoterminal.com/solana/pools/${p.address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/pool inline-flex items-center gap-2 outline-none focus-visible:underline"
                    >
                      <span className="type-body-sm font-medium">{p.name}</span>
                      <ArrowUpRight
                        aria-hidden
                        className="size-3.5 text-subtle-foreground transition-[translate,color] duration-(--duration-fast) ease-(--ease-out) group-hover/pool:translate-x-0.5 group-hover/pool:-translate-y-0.5 group-hover/pool:text-primary"
                      />
                    </a>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="type-micro text-subtle-foreground">{p.dexName}</span>
                      {p.isBondingCurve ? <Tag tone="muted">Bonding curve</Tag> : null}
                      {!p.isMajorPair ? <Tag tone="muted">Exotic pair</Tag> : null}
                      {p.isMajorPair && !p.eligible ? <Tag tone="muted">Too thin</Tag> : null}
                    </span>
                  </td>
                  <td className="type-data px-3 py-3 text-right">{formatUsd(p.reserveUsd, "compact")}</td>
                  <td className="type-data px-3 py-3 text-right">
                    {formatBps(p.feeBps)}
                    <span className="block text-[0.6875rem] text-subtle-foreground">
                      {p.feeSource === "pool-name" ? "from pool" : p.feeSource === "calibrated" ? "from fills" : "DEX default"}
                    </span>
                  </td>
                  <td className="type-data px-3 py-3 text-right">{formatUsd(p.volume24hUsd, "compact")}</td>
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2">
                      <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/[0.06]">
                        <span
                          className="absolute inset-0 origin-left rounded-full bg-lime transition-transform duration-(--duration-slow) ease-(--ease-out-strong)"
                          style={{ transform: `scaleX(${share})` }}
                        />
                      </span>
                      <span className="type-data w-10 text-right">{used ? `${Math.round(share * 100)}%` : "—"}</span>
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
