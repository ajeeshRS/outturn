"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import type { TokenSnapshot } from "@/lib/market/types"

const REFRESH_MS = 30_000

interface Result {
  address: string
  snapshot: TokenSnapshot | null
  error: string | null
}

async function fetchSnapshot(address: string, signal: AbortSignal): Promise<TokenSnapshot> {
  const res = await fetch(`/api/token/${address}`, { signal })
  const body = (await res.json()) as TokenSnapshot | { error: string }
  if (!res.ok || "error" in body) {
    throw new Error("error" in body ? body.error : `Request failed (${res.status})`)
  }
  return body
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Could not load market data.")

/**
 * Loads a token snapshot and refreshes it every 30s while the tab is visible.
 * While a new token loads, the previous snapshot stays on screen ("keep the frame").
 */
export function useTokenSnapshot(address: string) {
  const [result, setResult] = useState<Result | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const current = useRef(address)
  const refreshController = useRef<AbortController | null>(null)

  useEffect(() => {
    current.current = address
    refreshController.current?.abort()
    const ac = new AbortController()
    fetchSnapshot(address, ac.signal).then(
      (snapshot) => setResult({ address, snapshot, error: null }),
      (error) => {
        if (ac.signal.aborted) return
        setResult((prev) => ({ address, snapshot: prev?.snapshot ?? null, error: messageOf(error) }))
      },
    )
    return () => ac.abort()
  }, [address])

  const refresh = useCallback(async () => {
    const target = current.current
    refreshController.current?.abort()
    const ac = new AbortController()
    refreshController.current = ac
    setRefreshing(true)
    try {
      const snapshot = await fetchSnapshot(target, ac.signal)
      if (current.current !== target) return
      setResult((prev) => {
        // A rate-limited trades call shouldn't wipe trades already on screen.
        const keepTrades =
          snapshot.tradesError && prev?.address === target && prev.snapshot && prev.snapshot.trades.length > 0
        return {
          address: target,
          snapshot: keepTrades ? { ...snapshot, trades: prev.snapshot!.trades, tradesError: null } : snapshot,
          error: null,
        }
      })
    } catch (error) {
      if (ac.signal.aborted) return
      setResult((prev) => {
        if (prev?.address === target && prev.snapshot && !prev.error) return prev
        return { address: target, snapshot: prev?.snapshot ?? null, error: messageOf(error) }
      })
      toast.error("Refresh failed", { description: messageOf(error) })
    } finally {
      if (refreshController.current === ac) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh()
    }, REFRESH_MS)
    return () => {
      window.clearInterval(id)
      refreshController.current?.abort()
    }
  }, [refresh])

  const loaded = result?.address === address
  const status: "loading" | "ready" | "error" = !loaded ? "loading" : result.error ? "error" : "ready"

  return {
    status,
    snapshot: result?.snapshot ?? null,
    error: loaded ? result.error : null,
    refreshing,
    refresh,
  }
}
