import { Repeat2 } from "lucide-react"
import Link from "next/link"

import { ArrowLink, LiveDot, Tag } from "@/components/field/primitives"

export function Wordmark() {
  return (
    <Link href="/" className="group/mark inline-flex items-center gap-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
      <span className="inline-flex size-8 items-center justify-center rounded-md bg-lime text-ink transition-transform duration-(--duration-slow) ease-(--ease-out-strong) group-hover/mark:rotate-180">
        <Repeat2 aria-hidden className="size-4.5" strokeWidth={2.25} />
      </span>
      <span className="font-display text-[1.0625rem] font-[560] tracking-[-0.01em]">
        Round-Trip <span className="text-muted-foreground">Cost</span>
      </span>
    </Link>
  )
}

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="border-b border-border bg-forest/60">
        <div className="page-container flex min-h-9 items-center justify-center gap-3 py-2">
          <Tag tone="sand">
            <LiveDot className="size-1.5 [&>span]:size-1.5" tone="clay" />
            Live
          </Tag>
          <p className="type-body-sm truncate text-muted-foreground">
            Pool depth and recent fills from CoinGecko&apos;s on-chain API, refreshed every 30 seconds.
          </p>
        </div>
      </div>
      <div className="page-container flex h-16 items-center justify-between gap-6">
        <Wordmark />
        <nav aria-label="Primary" className="flex items-center gap-6">
          <ArrowLink href="#method" className="hidden sm:inline-flex">
            Method
          </ArrowLink>
          <ArrowLink href="https://www.geckoterminal.com/solana/pools" external>
            Data
          </ArrowLink>
        </nav>
      </div>
    </header>
  )
}
