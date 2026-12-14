import { ArrowRight, ArrowDown } from "lucide-react"
import Link from "next/link"
import { Orbit } from "@/components/site/orbit"
import { PoolList } from "@/components/site/pool-list"

const steps = [
  ["Choose a market", "Paste a Solana mint or explore recently indexed pools. Check the mint and reserves before comparing trades."],
  ["Test your exit", "Hold the token price flat and see how much cash comes back if pool depth stays the same, falls by a quarter or halves."],
  ["Set a cost limit", "Choose a budget for fees and price impact. Find the largest whole-dollar position that fits, or see when no size does."],
]

export default function Home() {
  return (
    <main>
      <section className="page-container home-hero">
        <div className="hero-copy">
          <p className="micro-link flex items-center gap-2 text-muted-foreground">
            <span className="size-2 rounded-full bg-primary" /> Solana liquidity calculator
          </p>
          <h1 className="editorial">Know your exit<br />before you enter.</h1>
          <p className="hero-summary">Estimate the cost of buying and selling a Solana token. See what you’d get back if half the liquidity disappeared.</p>
          <div className="flex flex-wrap gap-3">
            <Link className="pill" href="/calculator">Open calculator <ArrowRight size={17}/></Link>
            <a className="pill outline-pill" href="#how">How it works <ArrowDown size={16}/></a>
          </div>
        </div>
        <div className="hero-art"><Orbit /></div>
      </section>
      <section className="border-y border-border">
        <div className="page-container">
          <div className="flex items-center justify-between gap-4 py-5">
            <h2 className="micro-link">New Solana pools</h2>
            <Link href="/pools" className="micro-link flex items-center gap-2 text-muted-foreground hover:text-foreground">Explore pools <ArrowRight size={15}/></Link>
          </div>
          <PoolList preview />
        </div>
      </section>
      <section className="surface-light" id="how">
        <div className="page-container grid gap-12 py-20 md:grid-cols-2 md:py-28">
          <div>
            <h2 className="editorial text-5xl md:text-7xl">How it works</h2>
            <p className="type-body-lg mt-4 mb-7 max-w-sm text-muted-foreground">Round-Trip Cost uses CoinGecko’s on-chain pool reserves and recent trades. You can run a check without connecting a wallet.</p>
            <Link className="pill" href="/method">Read the method <ArrowRight size={16}/></Link>
          </div>
          <ol>{steps.map(([title, copy], index) => (
            <li key={title} className="flex gap-6 border-t border-border-strong py-6">
              <span className="micro-link pt-2">0{index+1}</span>
              <div><h3 className="editorial text-3xl">{title}</h3><p className="type-body mt-2 text-muted-foreground">{copy}</p></div>
            </li>
          ))}</ol>
        </div>
      </section>
    </main>
  )
}
