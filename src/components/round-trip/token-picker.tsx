"use client"

import { BadgeCheck, ChevronsUpDown, LoaderCircle, SearchX } from "lucide-react"
import { useEffect, useState } from "react"

import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatPrice, formatUsd, shortAddress } from "@/lib/format"
import { POPULAR_TOKENS } from "@/lib/market/popular"
import type { SearchResult, TokenInfo } from "@/lib/market/types"

import { TokenAvatar } from "./token-avatar"

export function TokenPicker({
  token,
  loading,
  onSelect,
}: {
  token: TokenInfo | null
  loading: boolean
  onSelect: (address: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateQuery = (next: string) => {
    setQuery(next)
    setSearching(next.trim().length >= 2)
    setError(null)
  }

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) return
    const ac = new AbortController()
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ac.signal })
        const body = (await res.json()) as { results: SearchResult[]; error?: string }
        setResults(body.results ?? [])
        setError(res.ok ? null : (body.error ?? "Search failed."))
      } catch {
        if (!ac.signal.aborted) setError("Search failed.")
      } finally {
        if (!ac.signal.aborted) setSearching(false)
      }
    }, 250)
    return () => {
      ac.abort()
      window.clearTimeout(id)
    }
  }, [query])

  const choose = (address: string) => {
    onSelect(address)
    setOpen(false)
    updateQuery("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="group/picker flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-foreground/[0.03] p-2.5 pr-3 text-left transition-[border-color,background-color] duration-(--duration-fast) ease-(--ease-out) outline-none hover:border-border-strong hover:bg-foreground/[0.05] focus-visible:ring-3 focus-visible:ring-ring/60 data-popup-open:border-border-strong"
        aria-label={token ? `Token: ${token.symbol}. Change token` : "Choose a token"}
      >
        <TokenAvatar src={token?.imageUrl} symbol={token?.symbol ?? "?"} className="size-9" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="type-heading-3 truncate">{token?.symbol ?? "Select token"}</span>
            {token ? <span className="type-data truncate text-muted-foreground">{formatPrice(token.priceUsd)}</span> : null}
          </span>
          <span className="type-body-sm block truncate text-muted-foreground">
            {token ? `${token.name} · ${shortAddress(token.address)}` : "Search by name, symbol or mint"}
          </span>
        </span>
        {loading ? (
          <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : (
          <ChevronsUpDown
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground transition-colors duration-(--duration-fast) group-hover/picker:text-foreground"
          />
        )}
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-(--anchor-width) min-w-80 p-0">
        <Command shouldFilter={false} className="bg-transparent">
          <CommandInput value={query} onValueChange={updateQuery} placeholder="Name, symbol or mint address" />
          <CommandList className="max-h-80">
            {query.trim().length < 2 ? (
              <CommandGroup heading="Popular on Solana">
                {POPULAR_TOKENS.map((t) => (
                  <CommandItem key={t.address} value={t.address} onSelect={() => choose(t.address)}>
                    <TokenAvatar src={null} symbol={t.symbol} className="size-6" />
                    <span className="font-medium">{t.symbol}</span>
                    <span className="truncate text-muted-foreground">{t.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : searching && results.length === 0 ? (
              <div className="flex items-center gap-2 px-3 py-6 text-sm text-muted-foreground">
                <LoaderCircle aria-hidden className="size-4 animate-spin" /> Searching pools…
              </div>
            ) : (
              <>
                <CommandEmpty>
                  <span className="flex flex-col items-center gap-2 text-muted-foreground">
                    <SearchX aria-hidden className="size-5" />
                    {error ?? "No Solana tokens match."}
                  </span>
                </CommandEmpty>
                {results.length > 0 ? (
                  <CommandGroup heading="Matches by liquidity">
                    {results.map((r) => (
                      <CommandItem key={r.address} value={r.address} onSelect={() => choose(r.address)}>
                        <TokenAvatar src={r.imageUrl} symbol={r.symbol} className="size-6" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate font-medium">{r.symbol}</span>
                            {r.listed ? (
                              <BadgeCheck aria-label="Listed on CoinGecko" className="size-3.5 text-primary" />
                            ) : null}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {r.name} · {shortAddress(r.address)}
                          </span>
                        </span>
                        <span className="type-data shrink-0 text-muted-foreground">{formatUsd(r.reserveUsd, "compact")}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ) : null}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
