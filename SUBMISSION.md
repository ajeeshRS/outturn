# Long Tail Track submission draft

## Public links and team

| Field | Complete before submitting |
| --- | --- |
| Link to your submission | Prefer the deployed app. Use the public repository if the app is unavailable. |
| Tweet link | Paste the published X post URL. |
| Public GitHub repository | Paste the public repository URL. |
| Demo video | Paste a public or unlisted YouTube, Loom or X link under three minutes. |
| Team members’ X handles | Add each confirmed @handle. |

## Project name and one-line pitch

Outturn helps Solana traders size a trade before buying by showing what it could cost to get out if half the liquidity disappears.

## What role does CoinGecko API play in your project?

CoinGecko powers the entire calculation. We discover new Solana pools, resolve a mint and use its pool reserves to estimate how much of a trade the market can absorb. We then hold price constant and compare what comes back under three exit conditions. Changing the exit depth changes the largest position that fits the user's cost budget. Recent swaps let users compare their size with actual trading activity and check the estimate against observed buy and sell prices when enough fills exist.

## How does your project use Solana?

Users can paste a Solana mint or choose a newly indexed pool. We identify which side of each pair is the selected token, combine eligible pool depth across Solana venues and convert the assumed network fee from SOL to dollars. We also flag launchpad pools where migration can change liquidity. The app is read-only and requires no wallet.

## Any feedback on building with CoinGecko API?

Getting token and DEX metadata alongside pools saved extra lookups. The hardest part was translating total reserves into liquidity available near the current price. A consistent field for active depth at several trade sizes, alongside the current swap fee and a virtual-reserve flag, would make cross-venue comparisons more accurate.

## Anything else?

Try the same $1,000 position in a familiar market and a newly indexed thin pool. Select half depth, then check whether any size fits a 5% budget. The pool table and recent trades make the inputs inspectable. The results are scenarios at a flat price, and the app never places an order.

## Suggested X post

What if half the liquidity disappears before you sell?

I built Outturn for long-tail Solana tokens. Pick a mint, compare three exits and see what trade size fits your cost budget. Powered by CoinGecko on-chain data.

[App link]

## Demo script · 2 minutes 30 seconds

| Time | Screen and narration |
| --- | --- |
| 0:00–0:20 | Open Outturn’s Round-Trip Cost calculator from the homepage and start on WIF. “I’m checking a $1,000 position. Even if the token price stays flat, what will I get back after two swaps?” |
| 0:20–0:45 | Keep the amount and 5% budget fixed. Open Find new thin pools and select a mint. “CoinGecko found this pool on Solana. Now we load the token’s other pools too.” |
| 0:45–1:15 | Point to the three cash amounts and read the current numbers. “Only exit depth changes. Here’s what comes back if liquidity stays put, and here’s what happens if half leaves.” |
| 1:15–1:45 | Select −50% depth. Apply Size down if offered. If no size fits, show the minimum instead. “The budget includes entry, exit and estimated fees. Even a small position can miss it.” |
| 1:45–2:15 | Show the pool table, source and trade evidence. “This is where the reserves and trades come from. A fresh pool may have too few fills to check the model, and launchpad reserves can behave differently.” |
| 2:15–2:30 | Return to the comparison. “Copy this URL to rerun the same scenario with fresh data. No wallet needed.” |

Before submitting, test all links signed out, check regional and team eligibility, and enter this project only in Long Tail under the supplied one-project, one-track rule. Use live values in the recording.
