# Outturn

*Know your exit before you enter.*

**What happens to a $1,000 trade if half the liquidity disappears before you sell?**

Outturn’s Round-Trip Cost calculator helps traders estimate the cost of entering and exiting thin Solana markets. It shows how much cash could come back at a flat token price and finds the largest whole-dollar position inside a chosen cost budget.

## Long Tail Track · December 2026

The first repository commits on December 12 cover the app, CoinGecko integration and cost model. The hackathon work includes new-pool discovery, a three-scenario exit stress test and sizing against the selected scenario. No wallet, signatures or funds are needed.

## Run locally

Use Node.js 22.12+ and pnpm 10.29.3. Internet access is needed for market data and Google Fonts.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). With no key, the server uses the public GeckoTerminal API. Rate limits apply. To use CoinGecko Pro, set both variables in an ignored local environment file and restart the server. Keep the key server-side. Never commit it.

```dotenv
COINGECKO_API_TIER=pro
COINGECKO_API_KEY=
```

Use tier `demo` for a Demo key. Check the source label below Assumptions. Run `pnpm test`, `pnpm lint` and `pnpm build` to verify the project.

## Judge walkthrough

1. Open the [calculator](http://localhost:3000/calculator) from the landing page. Start with WIF as a reference. Set $1,000 and a 5% round-trip budget.
2. Click **Find new thin pools**. Pick an example by mint. The reserve shown is for one pool. The calculator reloads the token's pools, so routed depth can differ. If discovery is empty, paste a Solana mint or use WIF and increase the size.
3. Compare cash returned at unchanged, 25% lower and 50% lower exit depth. Choose **−50% depth** to recalculate the estimate, cost curve and budget limit together.
4. Apply **Size down** if available. If no size fits, inspect the minimum cost. Check the pool table and recent trades to see how much evidence supports the model.
5. Copy the URL to share the mint, position, budget and exit setting. Reopening fetches current data. Other assumptions reset to defaults. Visit [Method](http://localhost:3000/method) for the formulas and limits.

## How CoinGecko and Solana power the app

[Server integration](src/lib/market/gecko.ts) · [Cost model](src/lib/model/roundtrip.ts) · [Trade checks](src/lib/model/evidence.ts) · [Tests](src/lib/model/roundtrip.test.ts)

| CoinGecko on-chain data | Product use |
| --- | --- |
| Solana new pools | Show up to three examples on the homepage and browse the full matching response on the [Pools page](http://localhost:3000/pools). Find distinct mints paired with supported quotes in pools with $500–$100,000 reserves. This filter applies to pools, not total token liquidity. |
| Pool search and token lookup | Resolve symbols or exact Solana mint addresses. A ticker alone cannot verify identity. |
| Token pools, DEX metadata and USD prices | Estimate depth, route weights, fee tiers and SOL-denominated network costs. |
| Primary pool trades | Compare size against recent swaps, estimate buy/sell price gaps and flag sell pressure. Missing trades leave the depth model available. |

The visible tab requests a snapshot every 30 seconds. Server caching and upstream delays can make observations older. Pool and trade requests are separate. A missing SOL price triggers an extra lookup. If that also fails the model omits network costs.

## Model and limits

- Use the first page of pools. Prefer SOL, selected SOL derivatives and stablecoin pairs with at least $500 in reserves. When none qualify, flag the deepest available pool as a fallback.
- Approximate each pool as a balanced constant-product market with quote depth equal to half its reported reserves. Split by depth or use one pool. Estimate fees from pool names or venue defaults.
- Apply input fees, then estimate received value as `input × depth / (depth + input)`. Assume the market resets before selling. Repeat with the selected exit depth, deduct exit fees and subtract two network fees.
- Auto keeps full depth for zero flags, 75% for one or two and 50% for three or more. This is a heuristic. Pool age, trade activity and other signals cannot predict withdrawals.
- Search $1 through $100 million in whole dollars. Fixed costs can make small trades expensive. Find the minimum cost percentage before searching for the largest size within budget.

These are scenario estimates. Concentrated liquidity, virtual reserves, launchpad migration, transfer restrictions, dynamic fees and price changes can make actual execution very different. Recent trades are observational and optional fee calibration can incorporate price movement. The app cannot verify sellability or execute swaps.
