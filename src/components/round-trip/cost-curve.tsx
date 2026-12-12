"use client"

import { motion } from "motion/react"
import { cn } from "cn"
import { useLayoutEffect, useMemo, useRef, useState } from "react"

import { Eyebrow } from "@/components/field/primitives"
import { formatPct, formatUsd } from "@/lib/format"
import { costCurve, niceFloor, roundTrip, type MarketParams } from "@/lib/model/roundtrip"

import { SIZE_MAX, SIZE_MIN } from "./size-input"

const HEIGHT = 236
const M = { top: 14, right: 14, bottom: 28, left: 44 }
const Y_STEPS = [0.004, 0.008, 0.01, 0.02, 0.04, 0.08, 0.1, 0.2, 0.4, 0.8, 1]
const X_TICKS = [10, 100, 1_000, 10_000, 100_000, 1_000_000]
const morph = { duration: 0.45, ease: [0.77, 0, 0.175, 1] as const }

export function CostCurve({
  params,
  sizeUsd,
  targetPct,
  fitUsd,
  minPct,
  scrubbing,
  onPickSize,
}: {
  params: MarketParams
  sizeUsd: number
  targetPct: number
  fitUsd: number | null
  minPct: number
  scrubbing: boolean
  onPickSize: (size: number) => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<{ x: number; size: number } | null>(null)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const innerW = width - M.left - M.right
  const innerH = HEIGHT - M.top - M.bottom
  const logMin = Math.log10(SIZE_MIN)
  const logMax = Math.log10(SIZE_MAX)
  const xOf = (s: number) => M.left + ((Math.log10(Math.min(Math.max(s, SIZE_MIN), SIZE_MAX)) - logMin) / (logMax - logMin)) * innerW
  const sizeAt = (x: number) => 10 ** (logMin + ((x - M.left) / innerW) * (logMax - logMin))

  const yMax = useMemo(() => {
    const want = Math.max(targetPct * 2.5, minPct * 2.5)
    return Y_STEPS.find((s) => s >= want) ?? 1
  }, [targetPct, minPct])
  const yOf = (p: number) => M.top + innerH - (Math.min(p, yMax * 1.2) / yMax) * innerH

  const curve = useMemo(() => costCurve(params, SIZE_MIN, SIZE_MAX, 96), [params])
  const linePath = curve.map((pt, i) => `${i ? "L" : "M"}${xOf(pt.sizeUsd).toFixed(2)},${yOf(pt.pct).toFixed(2)}`).join("")
  const areaPath = `${linePath}L${xOf(SIZE_MAX).toFixed(2)},${(M.top + innerH).toFixed(2)}L${M.left.toFixed(2)},${(M.top + innerH).toFixed(2)}Z`

  const current = roundTrip(sizeUsd, params).totalPct
  const cx = xOf(sizeUsd)
  const cy = Math.max(yOf(current), M.top)
  const offTop = current > yMax
  const fitX = fitUsd ? xOf(fitUsd) : null
  const fitY = fitUsd ? yOf(roundTrip(fitUsd, params).totalPct) : null
  const ty = yOf(targetPct)

  const hoverCost = hover ? roundTrip(hover.size, params) : null
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Eyebrow bracket>Round-trip cost by size</Eyebrow>
        <span className="type-micro text-subtle-foreground">Click the curve to set size</span>
      </div>
      <div ref={wrap} className="relative w-full select-none" style={{ height: HEIGHT }}>
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Round-trip cost rises with size. At ${formatUsd(sizeUsd)} it is ${formatPct(current)}.${fitUsd ? ` The largest size under ${formatPct(targetPct, 1)} is ${formatUsd(fitUsd)}.` : ""}`}
          className="block overflow-visible"
        >
          <defs>
            <clipPath id="plot-clip">
              <rect x={M.left} y={M.top - 2} width={innerW} height={innerH + 2} />
            </clipPath>
          </defs>

          {/* Grid + y axis */}
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={M.left + innerW} y1={yOf(t)} y2={yOf(t)} stroke="var(--border)" strokeWidth={1} />
              <text
                x={M.left - 8}
                y={yOf(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-subtle-foreground font-mono text-[10px]"
              >
                {trimPct(t)}
              </text>
            </g>
          ))}
          {/* X axis */}
          {X_TICKS.map((t) => (
            <text
              key={t}
              x={xOf(t)}
              y={HEIGHT - 8}
              textAnchor={t === SIZE_MIN ? "start" : "middle"}
              className="fill-subtle-foreground font-mono text-[10px]"
            >
              {formatUsd(t, "compact")}
            </text>
          ))}

          <g clipPath="url(#plot-clip)">
            <motion.path
              initial={false}
              animate={{ d: areaPath }}
              transition={morph}
              fill="var(--color-lime)"
              fillOpacity={0.08}
            />
            <motion.path
              initial={false}
              animate={{ d: linePath }}
              transition={morph}
              fill="none"
              stroke="var(--color-lime)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>

          {/* Budget line */}
          <g className="transition-transform duration-(--duration-slow) ease-(--ease-out-strong)" style={{ transform: `translateY(${ty}px)` }}>
            <line x1={M.left} x2={M.left + innerW} y1={0} y2={0} stroke="var(--color-sun)" strokeWidth={1} strokeOpacity={0.8} />
            <text x={M.left + innerW} y={-6} textAnchor="end" className="fill-caution font-mono text-[10px] uppercase tracking-wider">
              Budget {formatPct(targetPct, 1)}
            </text>
          </g>

          {/* Largest size under budget */}
          {fitX !== null && fitY !== null ? (
            <g
              className="transition-transform duration-(--duration-slow) ease-(--ease-out-strong)"
              style={{ transform: `translate(${fitX}px, ${fitY}px)` }}
            >
              <circle r={4} fill="var(--color-sun)" stroke="var(--card)" strokeWidth={2} />
              <text y={16} textAnchor="middle" className="fill-caution font-mono text-[10px]">
                {formatUsd(niceFloor(fitUsd!), "compact")}
              </text>
            </g>
          ) : null}

          {/* Current size */}
          <g
            className={cn(!scrubbing && "transition-transform duration-500 ease-(--ease-out-strong)")}
            style={{ transform: `translate(${cx}px, 0px)` }}
          >
            <line y1={M.top} y2={M.top + innerH} stroke="var(--foreground)" strokeOpacity={0.25} strokeWidth={1} />
          </g>
          <g
            className={cn(!scrubbing && "transition-transform duration-500 ease-(--ease-out-strong)")}
            style={{ transform: `translate(${cx}px, ${cy}px)` }}
          >
            <circle r={6} fill="var(--color-lime)" stroke="var(--card)" strokeWidth={2.5} />
            {offTop ? (
              <text y={16} textAnchor="middle" className="fill-foreground font-mono text-[10px]">
                {formatPct(current, 1)}
              </text>
            ) : null}
          </g>

          {/* Hover crosshair */}
          {hover && hoverCost ? (
            <g pointerEvents="none">
              <line x1={hover.x} x2={hover.x} y1={M.top} y2={M.top + innerH} stroke="var(--foreground)" strokeOpacity={0.5} strokeWidth={1} />
              <circle cx={hover.x} cy={Math.max(yOf(hoverCost.totalPct), M.top)} r={4} fill="var(--foreground)" stroke="var(--card)" strokeWidth={2} />
            </g>
          ) : null}

          <rect
            x={M.left}
            y={M.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            className="cursor-crosshair"
            onPointerMove={(e) => {
              const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect()
              const x = Math.min(Math.max(e.clientX - rect.left, M.left), M.left + innerW)
              setHover({ x, size: sizeAt(x) })
            }}
            onPointerLeave={() => setHover(null)}
            onClick={() => hover && onPickSize(niceFloor(hover.size))}
          />
        </svg>

        {hover && hoverCost ? (
          <div
            className="pointer-events-none absolute top-1 z-10 flex min-w-36 flex-col gap-1 rounded-md border border-border-strong bg-popover px-3 py-2 shadow-lg"
            style={{
              left: hover.x > width - 180 ? undefined : hover.x + 12,
              right: hover.x > width - 180 ? width - hover.x + 12 : undefined,
            }}
          >
            <span className="type-stat-sm">{formatPct(hoverCost.totalPct)}</span>
            <span className="flex items-center gap-2 type-data text-muted-foreground">
              <span aria-hidden className="h-0.5 w-3 rounded-full bg-lime" />
              at {formatUsd(niceFloor(hover.size), "compact")} · {formatUsd(hoverCost.totalUsd, "auto")} cost
            </span>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** Axis label with only the decimals the value needs: 0%, 1.25%, 2.5%. */
function trimPct(fraction: number) {
  return `${Number((fraction * 100).toFixed(2))}%`
}
