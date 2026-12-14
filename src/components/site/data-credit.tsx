import Image from "next/image"

// Dark-background artwork from https://brand.coingecko.com/resources/brand-kit
export function DataCredit({ terminal = false }: { terminal?: boolean }) {
  return (
    <a
      href={terminal ? "https://www.geckoterminal.com/" : "https://www.coingecko.com/en/api"}
      target="_blank"
      rel="noreferrer"
      className="inline-flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground hover:text-foreground"
    >
      Powered by
      <Image
        src={terminal ? "/geckoterminal.svg" : "/coingecko-api.svg"}
        alt={terminal ? "GeckoTerminal" : "CoinGecko API"}
        width={132}
        height={terminal ? 25 : 24}
        className="h-auto"
        unoptimized
      />
    </a>
  )
}
