import { Droplets, LogIn, LogOut, Receipt, type LucideIcon } from "lucide-react"

import { DashedRule, Eyebrow } from "@/components/field/primitives"

const STEPS: Array<{ n: string; icon: LucideIcon; title: string; body: string; formula: string }> = [
  {
    n: "01",
    icon: Droplets,
    title: "Depth",
    body: "We use the first page of CoinGecko pools paired with SOL, selected staking tokens or stablecoins, with at least $500 in reserves. We approximate quote depth as half of reserves and sum it across routed pools.",
    formula: "y = Σ TVLᵢ ÷ 2",
  },
  {
    n: "02",
    icon: LogIn,
    title: "Entry",
    body: "The swap fee comes off your input, then the curve. Buying s against depth y leaves you tokens worth s·y ÷ (y + s) at the pre-trade price.",
    formula: "impact = s² ÷ (y + s)",
  },
  {
    n: "03",
    icon: LogOut,
    title: "Exit",
    body: "We assume arbitrage resets the pool before you sell, so you pay impact again, against the depth that is left. Auto uses a rule of thumb. Zero flags keeps current depth, one or two reduce it by 25%, and three or more halve it.",
    formula: "y′ = y × exit factor",
  },
  {
    n: "04",
    icon: Receipt,
    title: "Fees & break-even",
    body: "Swap fees both ways, platform fees both ways, two priority fees. Break-even is the price rise that turns your proceeds back into your original stake.",
    formula: "m = (s + 2n) ÷ proceeds before network fees − 1",
  },
]

const LIMITS = [
  "Concentrated-liquidity pools (CLMM, DLMM) can be deeper near the price than their TVL suggests. The real-fills check shows when the model runs conservative.",
  "Swap fees come from the pool name when it states a tier, otherwise from the DEX's default tier. Dynamic-fee pools can charge more in volatile minutes.",
  "Price risk while you hold is not a cost and is not included. Break-even shows how far price has to move just to cover the round trip.",
  "An estimate for sizing decisions, not a quote and not financial advice.",
]

export function MethodSection() {
  return (
    <section id="method" className="surface-light scroll-mt-6">
      <div className="page-container flex flex-col gap-12 py-16 md:gap-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end">
          <div className="flex flex-col gap-4">
            <Eyebrow bracket>Method</Eyebrow>
            <h1 className="editorial max-w-xl text-5xl text-balance md:text-7xl">How we estimate costs</h1>
          </div>
          <p className="type-body-lg max-w-lg text-muted-foreground md:justify-self-end">
            We compare the estimate with recent trades when enough fills are available. You can use those fills to adjust the assumed fee.
          </p>
        </div>

        <ol className="grid gap-10 md:grid-cols-2 xl:grid-cols-4 xl:gap-8">
          {STEPS.map((step, i) => (
            <li key={step.n} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-forest text-lime">
                  <step.icon aria-hidden className="size-4.5" strokeWidth={1.75} />
                </span>
                <span className="type-eyebrow text-subtle-foreground">{step.n}</span>
                {i < STEPS.length - 1 ? <DashedRule className="hidden flex-1 xl:block" /> : null}
              </div>
              <h2 className="type-heading-2">{step.title}</h2>
              <p className="type-body text-muted-foreground">{step.body}</p>
              <code className="type-data mt-auto self-start rounded-sm bg-sage-200/70 px-2 py-1.5 text-ink">
                {step.formula}
              </code>
            </li>
          ))}
        </ol>

        <div className="grid gap-6 border-t border-border pt-10 md:grid-cols-[14rem_minmax(0,1fr)]">
          <Eyebrow bracket>Limits</Eyebrow>
          <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">
            {LIMITS.map((l) => (
              <li key={l} className="type-body-sm flex gap-3 text-muted-foreground">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-moss" />
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
