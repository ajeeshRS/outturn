import { PoolList } from "@/components/site/pool-list"

export const metadata = { title: "New Solana pools · Round-Trip Cost" }

export default function Pools() {
  return <main className="page-container flex-1 py-14">
    <h1 className="editorial text-5xl md:text-7xl">New Solana pools</h1>
    <p className="type-body-lg mt-4 mb-10 max-w-2xl text-muted-foreground">Explore new pairs with $500–$100,000 in pool reserves from CoinGecko. Verify the mint before opening a calculation. The calculator checks other pools for the same token too.</p>
    <PoolList />
  </main>
}
