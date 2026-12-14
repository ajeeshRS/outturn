"use client"

import { ArrowDown, CircleAlert, RotateCw } from "lucide-react"
import { motion } from "motion/react"
import { cn } from "cn"
import { useEffect, useMemo, useRef, useState } from "react"

import { DataCredit } from "@/components/site/data-credit"
import { Eyebrow, LiveDot, Panel } from "@/components/field/primitives"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatPct, formatUsd } from "@/lib/format"
import { DEFAULT_TOKEN, POPULAR_TOKENS } from "@/lib/market/popular"
import {
  compareModel,
  EXIT_PRESETS,
  isConclusive,
  exitSignals,
  impliedFeeBps,
  modelSpreadForPool,
  observedSpread,
  sizePercentile,
  suggestedExitPreset,
  tradeStats,
} from "@/lib/model/evidence"
import { deriveParams, maxSizeUnder, positionUsd, roundTrip } from "@/lib/model/roundtrip"

import { Assumptions, type AssumptionState } from "./assumptions"
import { CostBreakdownView, CostHero } from "./cost-summary"
import { CostCurve } from "./cost-curve"
import { ExitOutlookCard, ModelCheckCard, TapeCard } from "./evidence"
import { BudgetPicker, FitToBudget } from "./fit-to-budget"
import { PoolsTable } from "./pools-table"
import { ThinPools } from "./thin-pools"
import { ExitTest } from "./exit-test"
import { SizeInput } from "./size-input"
import { TokenPicker } from "./token-picker"
import { useTokenSnapshot } from "./use-token-snapshot"

const DEFAULT_SIZE = 1_000
const DEFAULT_TARGET = 0.02

const DEFAULT_ASSUMPTIONS: AssumptionState = {
  route: "routed",
  exitPreset: "auto",
  platformFeeBps: 0,
  networkFeeSol: 0.0005,
  calibrate: false,
}

const enter = {
  hidden: { opacity: 0, y: 8 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4, ease: [0.23, 1, 0.32, 1] as const },
  }),
}

export function RoundTripApp() {
  const [address, setAddress] = useState(DEFAULT_TOKEN)
  const [sizeUsd, setSizeUsd] = useState(DEFAULT_SIZE)
  const [targetPct, setTargetPct] = useState(DEFAULT_TARGET)
  const [assumptions, setAssumptions] = useState(DEFAULT_ASSUMPTIONS)
  const [assumptionsOpen, setAssumptionsOpen] = useState(false)
  const [scrubbing, setScrubbing] = useState(false)
  const hydrated = useRef(false)

  // Read shareable state from the URL once, then mirror changes back into it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get("token")
    const size = Number(params.get("size"))
    const budget = Number(params.get("budget"))
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from the URL */
    const exit = EXIT_PRESETS.find((p) => p.id === params.get("exit"))
    if (exit) setAssumptions((a) => ({ ...a, exitPreset: exit.id }))
    if (token) setAddress(token)
    if (Number.isFinite(size) && size > 0) setSizeUsd(positionUsd(size))
    if (Number.isFinite(budget) && budget > 0 && budget <= 50) setTargetPct(budget / 100)
    /* eslint-enable react-hooks/set-state-in-effect */
    hydrated.current = true
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    const id = window.setTimeout(() => {
      const params = new URLSearchParams({
        token: address,
        exit: assumptions.exitPreset,
        size: String(Math.round(sizeUsd)),
        budget: String(+(targetPct * 100).toFixed(3)),
      })
      window.history.replaceState(null, "", `?${params}`)
    }, 300)
    return () => window.clearTimeout(id)
  }, [address, sizeUsd, targetPct, assumptions.exitPreset])

  const { status, snapshot, error, refreshing, refresh } = useTokenSnapshot(address)
  const switching = status === "loading" && snapshot !== null && snapshot.token.address !== address

  const derived = useMemo(() => {
    if (!snapshot) return null
    const primary = snapshot.pools.find((p) => p.address === snapshot.primaryPoolAddress) ?? null
    const stats = tradeStats(snapshot.trades)
    const signals = exitSignals(snapshot, primary, stats)
    const suggested = suggestedExitPreset(signals)
    const presetId = assumptions.exitPreset === "auto" ? suggested : assumptions.exitPreset
    const preset = EXIT_PRESETS.find((p) => p.id === presetId) ?? EXIT_PRESETS[0]
    const observed = observedSpread(snapshot.trades)
    const modelPct = observed && primary ? modelSpreadForPool(primary, observed.medianSizeUsd) : null
    const implied = observed && primary && isConclusive(observed) ? impliedFeeBps(primary, observed) : null
    const calibrated = assumptions.calibrate && implied !== null && primary !== null
    const pools = calibrated
      ? snapshot.pools.map((p) =>
          p.address === primary.address ? { ...p, feeBps: implied, feeSource: "calibrated" as const } : p,
        )
      : snapshot.pools
    const { params, legs } = deriveParams(
      pools,
      {
        route: assumptions.route,
        exitDepthFactor: preset.factor,
        platformFeeBps: assumptions.platformFeeBps,
        networkFeeSol: assumptions.networkFeeSol,
        lpFeeOverrideBps: null,
      },
      snapshot.solPriceUsd,
    )
    return {
      primary,
      stats,
      signals,
      suggested,
      preset,
      params,
      legs,
      observed,
      modelPct,
      implied,
      calibrated,
      pools,
      agreement: observed && modelPct !== null ? compareModel(observed, modelPct) : null,
      eligibleCount: snapshot.pools.filter((p) => p.eligible).length,
    }
  }, [snapshot, assumptions])

  const breakdown = useMemo(() => (derived ? roundTrip(sizeUsd, derived.params) : null), [derived, sizeUsd])
  const limit = useMemo(() => (derived ? maxSizeUnder(targetPct, derived.params) : null), [derived, targetPct])
  const percentile = useMemo(() => (snapshot ? sizePercentile(snapshot.trades, sizeUsd) : 0), [snapshot, sizeUsd])

  const ready = Boolean(snapshot && derived && breakdown && limit)
  const suggestedLabel = derived
    ? derived.suggested === "same"
      ? "Unchanged"
      : (EXIT_PRESETS.find((p) => p.id === derived.suggested)?.label.replace(" depth", "") ?? "")
    : ""

  return (
    <div className="flex flex-col gap-3">
      {status === "ready" && breakdown && snapshot && (
        <a href="#results" className="sticky top-0 z-10 flex items-center justify-between gap-3 border-y border-border bg-background py-4 lg:hidden">
          <span className="type-body-sm min-w-0 truncate">{snapshot.token.symbol} round-trip cost</span>
          <span className="type-data flex shrink-0 items-center gap-2">
            <span className={breakdown.totalPct > targetPct ? "text-caution" : "text-primary"}>
              {formatPct(breakdown.totalPct)}
            </span>
            {formatUsd(breakdown.totalUsd)} <ArrowDown size={15} />
          </span>
        </a>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] lg:gap-8">
        {/* ---------------- Inputs ---------------- */}
        <Panel className="flex min-w-0 flex-col gap-6 self-start p-5">
          <div className="flex flex-col gap-3">
            <Eyebrow>Token</Eyebrow>
            <TokenPicker
              token={snapshot?.token ?? null}
              loading={status === "loading"}
              onSelect={(a) => setAddress(a)}
            />
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_TOKENS.slice(0, 6).map((t) => (
                <button
                  key={t.address}
                  type="button"
                  onClick={() => setAddress(t.address)}
                  aria-pressed={t.address === address}
                  className={cn(
                    "type-micro h-6 cursor-pointer rounded-xs px-2 transition-[background-color,color] duration-(--duration-fast) ease-(--ease-out) outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                    t.address === address
                      ? "bg-sand text-ink"
                      : "bg-foreground/[0.05] text-muted-foreground hover:bg-foreground/[0.09] hover:text-foreground",
                  )}
                >
                  {t.symbol}
                </button>
              ))}
            </div>
            <ThinPools onSelect={setAddress} />
          </div>

          <SizeInput
            value={sizeUsd}
            onChange={setSizeUsd}
            onScrub={setScrubbing}
            tokenPriceUsd={snapshot?.token.priceUsd ?? null}
            tokenSymbol={snapshot?.token.symbol ?? null}
            solPriceUsd={snapshot?.solPriceUsd ?? null}
          />

          <BudgetPicker value={targetPct} onChange={setTargetPct} />

          <Assumptions
            value={assumptions}
            onChange={setAssumptions}
            suggestedExit={derived?.suggested ?? "same"}
            eligiblePools={derived?.eligibleCount ?? 0}
            open={assumptionsOpen}
            onOpenChange={setAssumptionsOpen}
          />

          <DataStatus
            fetchedAt={snapshot?.fetchedAt ?? null}
            source={snapshot?.source ?? null}
            refreshing={refreshing || status === "loading"}
            onRefresh={refresh}
          />
        </Panel>

        {/* ---------------- Results ---------------- */}
        <div
          id="results"
          aria-busy={status === "loading"}
          className={cn(
            "flex min-w-0 scroll-mt-16 flex-col gap-6 transition-opacity duration-(--duration-base) ease-(--ease-out)",
            switching && "opacity-55",
          )}
        >
          {status === "error" && !switching ? (
            <ErrorPanel message={error} onRetry={refresh} />
          ) : ready && snapshot && derived && breakdown && limit ? (
            <>
              <motion.div variants={enter} initial="hidden" animate="show" custom={0}>
                <Panel className="grid grid-cols-1 gap-8 p-5 md:p-7 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  <CostHero breakdown={breakdown} targetPct={targetPct} animated={!scrubbing} />
                  <CostBreakdownView
                    breakdown={breakdown}
                    params={derived.params}
                    targetPct={targetPct}
                    exitLabel={derived.preset.label}
                    networkFeeSol={assumptions.networkFeeSol}
                  />
                </Panel>
              </motion.div>

              <ExitTest
                params={derived.params}
                size={sizeUsd}
                budget={targetPct}
                selected={assumptions.exitPreset}
                onSelect={(exitPreset) => setAssumptions((a) => ({ ...a, exitPreset }))}
                warning={derived.eligibleCount === 0
                  ? "No eligible major pair. This estimate uses the deepest available pool only."
                  : derived.primary?.isBondingCurve
                    ? "Launchpad pool. Virtual reserves and migration can make actual exits differ sharply from this estimate."
                    : null}
              />

              <motion.div
                variants={enter}
                initial="hidden"
                animate="show"
                custom={1}
                className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]"
              >
                <Panel className="p-5">
                  <FitToBudget
                    sizeUsd={sizeUsd}
                    targetPct={targetPct}
                    limit={limit}
                    onApply={(s) => setSizeUsd(s)}
                  />
                </Panel>
                <Panel className="p-5">
                  <CostCurve
                    params={derived.params}
                    sizeUsd={sizeUsd}
                    targetPct={targetPct}
                    fitUsd={limit.maxSizeUsd}
                    minPct={limit.minPct}
                    scrubbing={scrubbing}
                    onPickSize={(s) => setSizeUsd(positionUsd(s))}
                  />
                </Panel>
              </motion.div>

              <motion.div
                variants={enter}
                initial="hidden"
                animate="show"
                custom={2}
                className="grid grid-cols-1 gap-6 md:grid-cols-3"
              >
                <TapeCard
                  trades={snapshot.trades}
                  stats={derived.stats}
                  percentile={percentile}
                  sizeUsd={sizeUsd}
                  tradesError={snapshot.tradesError}
                />
                <ModelCheckCard
                  observed={derived.observed}
                  modelPct={derived.modelPct}
                  agreement={derived.agreement}
                  poolLabel={derived.primary ? `${derived.primary.name} on ${derived.primary.dexName}` : null}
                  assumedFeeBps={derived.primary?.feeBps ?? null}
                  impliedFeeBps={derived.implied}
                  calibrated={derived.calibrated}
                  onCalibrate={(on) => setAssumptions((a) => ({ ...a, calibrate: on }))}
                  tradesError={snapshot.tradesError}
                />
                <ExitOutlookCard
                  signals={derived.signals}
                  suggestedLabel={suggestedLabel}
                  usingLabel={derived.preset.label}
                  isAuto={assumptions.exitPreset === "auto"}
                />
              </motion.div>

              <motion.div variants={enter} initial="hidden" animate="show" custom={3}>
                <PoolsTable pools={derived.pools} legs={derived.legs} />
              </motion.div>
            </>
          ) : (
            <ResultsSkeleton />
          )}
        </div>
      </div>
    </div>
  )
}

function DataStatus({
  fetchedAt,
  source,
  refreshing,
  onRefresh,
}: {
  fetchedAt: number | null
  source: string | null
  refreshing: boolean
  onRefresh: () => void
}) {
  // Clock starts after mount so the prerendered shell stays deterministic.
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const age = fetchedAt ? Math.max(0, Math.round(((now ?? fetchedAt) - fetchedAt) / 1000)) : null
  const tier = source === "coingecko-pro" ? "Pro · " : source === "coingecko-demo" ? "Demo · " : ""

  return (
    <div className="flex items-center gap-2 border-t border-border pt-4">
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        {source && <DataCredit terminal={source === "geckoterminal"} />}
        <span className="type-data flex items-center gap-2 text-xs text-muted-foreground">
          {source && <LiveDot />}
          {tier}{age === null ? "No snapshot yet" : age < 5 ? "Just now" : `${age}s ago`} · refreshes every 30s
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Refresh market data"
        onClick={onRefresh}
        disabled={refreshing}
      >
        <RotateCw className={cn(refreshing && "animate-spin")} />
      </Button>
    </div>
  )
}

function ErrorPanel({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <Panel className="flex flex-col items-start gap-4 p-7">
      <Eyebrow bracket icon={CircleAlert}>
        Couldn&apos;t load this token
      </Eyebrow>
      <p className="type-heading-3 max-w-lg">{message ?? "Something went wrong."}</p>
      <p className="type-body-sm max-w-lg text-muted-foreground">
        Pick another token, paste a mint address, or retry. Without a CoinGecko API key the public endpoint allows
        about 30 requests a minute.
      </p>
      <Button variant="outline" onClick={onRetry}>
        Retry
        <RotateCw data-icon="inline-end" />
      </Button>
    </Panel>
  )
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-label="Loading market data">
      <Panel className="grid gap-8 p-7 xl:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-3 w-32 bg-foreground/[0.06]" />
          <Skeleton className="h-16 w-56 bg-foreground/[0.06]" />
          <Skeleton className="h-4 w-full bg-foreground/[0.06]" />
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-full bg-foreground/[0.06]" />
          <Skeleton className="h-4 w-full bg-foreground/[0.06]" />
          <Skeleton className="h-4 w-full bg-foreground/[0.06]" />
          <Skeleton className="h-4 w-2/3 bg-foreground/[0.06]" />
        </div>
      </Panel>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[17rem_1fr]">
        <Skeleton className="h-56 rounded-xl bg-foreground/[0.04]" />
        <Skeleton className="h-56 rounded-xl bg-foreground/[0.04]" />
      </div>
    </div>
  )
}

