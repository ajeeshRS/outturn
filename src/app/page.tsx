import { ArrowLink, Eyebrow } from "@/components/field/primitives"
import { RoundTripApp } from "@/components/round-trip/round-trip-app"
import { MethodSection } from "@/components/site/method-section"
import { SiteHeader, Wordmark } from "@/components/site/site-header"

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="page-container flex flex-col gap-10 pt-12 pb-16 md:gap-14 md:pt-20 md:pb-24">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end">
            <div className="flex flex-col gap-5">
              <Eyebrow bracket>Solana · Pre-trade check</Eyebrow>
              <h1 className="type-display-1 max-w-3xl text-balance">Know the round trip before you enter.</h1>
            </div>
            <p className="type-body-lg max-w-md text-muted-foreground lg:justify-self-end lg:pb-3">
              Entry impact, projected exit impact and every fee as one number at your size, priced from live pool
              depth and checked against recent fills.
            </p>
          </div>
          <RoundTripApp />
        </section>
        <MethodSection />
      </main>
      <footer className="border-t border-border">
        <div className="page-container flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <Wordmark />
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
            <span className="type-body-sm text-muted-foreground">Estimates only. Not financial advice.</span>
            <ArrowLink href="https://www.coingecko.com/en/api" external>
              CoinGecko API
            </ArrowLink>
          </div>
        </div>
      </footer>
    </>
  )
}
