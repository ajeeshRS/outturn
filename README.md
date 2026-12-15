# Outturn

**Know your exit before you enter.** Outturn helps Solana traders estimate what they’ll get back from a thin market and find a trade size that fits their cost budget.

[Open Outturn](https://outturn-gecko.vercel.app/) · [Try a $1,000 exit stress test](https://outturn-gecko.vercel.app/calculator?token=EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm&size=1000&budget=5&exit=stressed) · [Explore new pools](https://outturn-gecko.vercel.app/pools) · [Read the method](https://outturn-gecko.vercel.app/method)

## Long Tail Track · December 2026

A trader can buy a newly launched token today and face a much thinner pool when they sell. Even if the token price stays flat, the sale can return far less than the original stake. Outturn isolates that cost by changing exit liquidity while keeping the entry and market price fixed.

We built Outturn during the hackathon, starting December 12. The work includes the [CoinGecko integration and cost model](https://github.com/ajeeshRS/outturn/commit/ec3d6f9), [whole-dollar sizing](https://github.com/ajeeshRS/outturn/commit/654939c), [new-pool discovery](https://github.com/ajeeshRS/outturn/commit/e5b5fcd) and [exit comparison](https://github.com/ajeeshRS/outturn/commit/de14a2a).

## Try it in 90 seconds

No wallet, funds or API key are needed to try the live app.

1. **Start with a reference trade.** [Open WIF at $1,000](https://outturn-gecko.vercel.app/calculator?token=EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm&size=1000&budget=5&exit=stressed) with a 5% round-trip cost budget. Compare the cash returned at full, 75% and 50% exit depth.
2. **Switch to a thin market.** Choose **Find new thin pools** in the calculator and select a mint. This keeps the size and budget fixed. If discovery is empty, paste a Solana mint you know. Verify the mint because symbols can repeat.
3. **Test the exit.** Switch between **Same depth** and **−50% depth**. Watch the projected exit impact, break-even move and largest affordable position change. Apply **Size down** if offered. If no size fits, inspect the minimum estimated cost.
4. **Check the inputs.** Review the pool table and recent swaps. Discovery shows one pool’s reserves, while the calculator can combine several pools for the same mint. Sparse trading can leave the fill comparison inconclusive.

Copy the calculator URL to share the mint, size, budget and exit setting. Reopening it fetches current data and resets other assumptions to their defaults.

## Worked example

This example uses the [thin-pool test fixture](src/lib/model/roundtrip.test.ts), not a live token or an executed trade. A $100 purchase enters a pool with $950 of quote-side depth. Each swap costs 1%, each transaction costs $0.03, and the platform fee is zero.

| Depth when selling | Cash back on $100 | Round-trip cost | Largest trade within a 5% budget |
| --- | ---: | ---: | ---: |
| Unchanged | $81.12 | 18.88% | $12 |
| Down 25% | $78.87 | 21.13% | $10 |
| Down 50% | $74.73 | 25.27% | $7 |

With half the exit depth, the largest position that fits falls from $12 to $7. The model checks whole-dollar sizes because fixed network fees can make even small trades exceed the budget.

## How CoinGecko and Solana power the calculation

Outturn reads Solana on-chain data through the [CoinGecko API](https://www.coingecko.com/en/api). The [server integration](src/lib/market/gecko.ts) resolves mints, identifies which side of each pair the trader holds and normalizes swaps into buys and sells for that token.

| CoinGecko endpoint under `/onchain` | What it drives |
| --- | --- |
| `/networks/solana/new_pools` | Discover distinct mints in new pools with $500–$100,000 in reported reserves and a supported quote asset. |
| `/search/pools` and `/networks/solana/tokens/{mint}` | Search Solana pairs, resolve an exact mint and look up the SOL price for network fees when needed. |
| `/networks/solana/tokens/{mint}/pools` | Estimate available depth, routing weights and swap fees using pool reserves, pair names and DEX metadata. |
| `/networks/solana/pools/{pool}/trades` | Compare the position with recent swap sizes, measure buy/sell price gaps and assess sell pressure in the primary pool. |

The calculator requests a fresh snapshot every 30 seconds while visible. Caching and upstream delays can make observations older. If recent trades are unavailable, the depth estimate still works. If the SOL price lookup also fails, the estimate omits network costs.

## Model and limitations

- **Depth.** The [cost model](src/lib/model/roundtrip.ts) uses the first page of token pools. It prefers SOL, selected SOL derivatives and stablecoin pairs with at least $500 in reserves. If none qualify, it flags the deepest available pool as a fallback.
- **Execution.** Each pool is approximated as a balanced constant-product market with half its reserves on the quote side. For input after fees, received value is `input × depth / (depth + input)`. The model assumes the market resets before the sale, applies the selected exit depth and deducts fees for both legs.
- **Auto mode.** [Exit signals](src/lib/model/evidence.ts) include pool age, trading activity and launchpad status. Zero flags keep full depth, one or two use 75%, and three or more use 50%. These are scenarios, not predictions.
- **Sizing.** The calculator searches $1 through $100 million for the largest whole-dollar size within budget. It accounts for fixed fees by finding the minimum cost percentage first.

Actual fills can differ because of concentrated liquidity, virtual reserves, migration, transfer restrictions, dynamic fees and price changes. [Fee estimates](src/lib/market/fees.ts) use pool names or venue defaults. Optional calibration from recent fills can also capture price movement. Outturn cannot verify sellability or execute trades.

## Run locally

Use Node.js 22.12+ and pnpm 10.29.3. Internet access is required for market data and Google Fonts.

```sh
git clone https://github.com/ajeeshRS/outturn.git
cd outturn
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Next.js, usually [localhost:3000](http://localhost:3000). With no key, the server uses the public [GeckoTerminal API](https://www.geckoterminal.com/). Rate limits apply.

For CoinGecko Pro, copy [`.env.example`](.env.example) to `.env.local`, set the variables below and restart the server. Use `demo` for a Demo key. Keep the key server-side and never commit it.

```dotenv
COINGECKO_API_TIER=pro
COINGECKO_API_KEY=
```

Check the provider and tier below **Assumptions** in the calculator.

### Verify the project

```sh
pnpm test
pnpm lint
pnpm build
```
