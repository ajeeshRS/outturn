"use client"

import { ArrowUpRight, RotateCw } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { formatUsd } from "@/lib/format"
import type { thinPools } from "@/lib/market/gecko"
import { TokenAvatar } from "@/components/round-trip/token-avatar"

type Rows = Awaited<ReturnType<typeof thinPools>>

export function PoolList({ preview = false }: { preview?: boolean }) {
  const [rows, setRows] = useState<Rows | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/thin-pools", { signal: controller.signal }).then(async r => {
      if (!r.ok) throw new Error()
      const data = await r.json()
      if (!controller.signal.aborted) setRows(data)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [attempt])
  const refresh = <button type="button" disabled={!rows && !failed} className="micro-link flex cursor-pointer items-center gap-2 py-3 disabled:opacity-50"
    onClick={() => {setRows(null); setFailed(false); setAttempt(a => a+1)}}>
    <RotateCw size={14}/> Refresh
  </button>
  return <div className="min-h-24 border-t border-border">
    {!preview && <div className="flex items-center justify-between py-2">
      <span className="micro-link text-muted-foreground">Pair / Mint</span>{refresh}
    </div>}
    {rows?.length ? <div className={preview ? "grid lg:grid-cols-3" : ""}>
      {rows.slice(0, preview ? 3 : undefined).map(({address, symbol, counter, reserve, imageUrl}) => (
        <Link key={address} href={`/calculator?token=${address}`}
          className={`group flex min-w-0 items-center gap-3 py-6 hover:bg-foreground/5 ${preview ? "max-lg:not-first:border-t lg:px-4 lg:not-first:border-l lg:first:pl-0 border-border" : "border-t border-border"}`}>
          <TokenAvatar src={imageUrl} symbol={symbol} className="size-10"/>
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium"><bdi>{symbol}</bdi> <span className="text-muted-foreground">/ {counter}</span></div>
            <div className="mt-1 truncate font-mono text-xs text-muted-foreground" title={address}>
              {preview ? address.slice(0,5)+"…"+address.slice(-5) : <span className="whitespace-normal break-all">{address}</span>}
            </div>
          </div>
          <div className="text-right">
            <p className="type-data">{formatUsd(reserve,"whole")}</p>
            <p className="mt-1 text-xs text-muted-foreground">Reserves</p>
          </div>
          <ArrowUpRight size={18} className="mx-1 text-muted-foreground group-hover:text-primary" />
        </Link>
      ))}
    </div> : <div role="status" className="flex min-h-24 flex-wrap items-center justify-between gap-3 text-muted-foreground">
      {failed ? "Couldn’t load pools from CoinGecko." : rows ? "No new pools match right now." : "Loading pools from CoinGecko…"}
      {preview && (failed || rows) && refresh}
      {(failed || rows) && <Link className="underline" href="/calculator">Check a mint instead</Link>}
    </div>}
  </div>
}
