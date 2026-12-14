import { useState } from "react"
import { Button } from "@/components/ui/button"
import { formatUsd } from "@/lib/format"
import type { thinPools } from "@/lib/market/gecko"

export function ThinPools({ onSelect }: { onSelect: (address: string) => void }) {
  const [pools, setPools] = useState<Awaited<ReturnType<typeof thinPools>>>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  async function discover() {
    setLoading(true)
    setMessage("")
    setPools([])
    try {
      const response = await fetch("/api/thin-pools")
      if (!response.ok) throw new Error()
      const rows = await response.json()
      setPools(rows.slice(0, 3))
      if (!rows.length) setMessage("No matching pools right now. Try a mint address.")
    } catch {
      setMessage("Couldn’t fetch new pools. Retry or paste a mint.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-w-0 gap-2">
      <Button variant="outline" disabled={loading} onClick={discover}>
        {loading ? "Checking Solana pools…" : "Find new thin pools"}
      </Button>
      <div aria-live="polite" className="type-body-sm text-muted-foreground empty:hidden">
        {message}
        {pools.length > 0 && (
          <>
            <p>New pools with $500–$100K in reserves. Verify the mint before relying on a ticker.</p>
            {pools.map(({ address, symbol, counter, reserve }) => (
              <button key={address} type="button" title={address} onClick={() => onSelect(address)}
                className="mt-2 flex w-full cursor-pointer items-center justify-between gap-3 rounded-sm bg-foreground/5 px-3 py-2 text-left hover:bg-foreground/10">
                <span className="min-w-0">
                  <bdi className="block truncate text-foreground">{symbol} / {counter}</bdi>
                  <span className="type-data">{address.slice(0, 5)}…{address.slice(-5)}</span>
                </span>
                <span className="type-data shrink-0">{formatUsd(reserve, "whole")}</span>
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
