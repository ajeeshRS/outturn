# Round-Trip Cost

The full cost of buying **and later selling** any Solana token at your size, before you enter.

Most tools show entry slippage. This shows entry impact, projected exit impact and every fee as one
number, the price move you need just to break even, and the largest size that keeps the round trip
inside your budget.

## What it shows

- **Round-trip cost** at your size, in % and $, with a budget bar split into entry impact, fees and
  projected exit impact.
- **Break-even move**: how far price has to rise before you are back to even.
- **Fit to budget**: one click sizes you down (or up) to the largest size under your target.
- **Cost curve** across sizes on a log scale. Click anywhere on it to set the size.
- **Evidence from recent trades** in the main pool:
  - how your size ranks against the tape,
  - a check of the model against real fills (the median buy/sell price gap of nearby fills, compared
    with what the model predicts at the same size), with optional calibration of the swap fee,
  - exit-outlook signals (pool age, sell pressure, drawdown, liquidity vs. market cap, turnover,
    bonding curve) that set the default exit depth.
- **Liquidity used**: every pool, its depth, its fee and its share of the route.

## How the number is built

1. **Depth**: SOL and stablecoin pools from CoinGecko's on-chain API. Each pool is treated as a
   constant-product curve with half its TVL on the quote side. Routed depth sums across pools, which
   is how an aggregator splitting by depth behaves.
2. **Entry**: the swap fee comes off the input, then impact `s² / (y + s)`.
3. **Exit**: arbitrage resets the pool before you sell, so you pay impact again against
   `y × exit factor`.
4. **Fees**: swap fees both ways, optional platform or bot fee both ways, two priority fees.
   Break-even is `(s + 2n) / proceeds − 1`.

The math is in [`src/lib/model`](src/lib/model) and covered by unit tests.

## Stack

Next.js 16 (App Router, Cache Components), Tailwind CSS v4, shadcn/ui on Base UI, Motion,
NumberFlow, lucide-react, Vitest. pnpm.

## Design system

[`design/`](design) holds the **Field** design language: tokens in DTCG format plus the rationale.
Tokens are implemented in [`src/app/globals.css`](src/app/globals.css).

## Run

```bash
pnpm install
cp .env.example .env.local   # optional: add a CoinGecko API key
pnpm dev
```

Without a key the app uses the public GeckoTerminal endpoint (CoinGecko's on-chain API), which allows
about 30 requests a minute. Each token load uses two requests, and the app refreshes every 30 seconds.

```bash
pnpm test    # model unit tests
pnpm lint
pnpm build
```

Estimates only. Not financial advice.
