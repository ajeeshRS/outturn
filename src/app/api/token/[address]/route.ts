import type { NextRequest } from "next/server"

import { getTokenSnapshot } from "@/lib/market/gecko"
import { MarketDataError } from "@/lib/market/types"

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/token/[address]">) {
  const { address } = await ctx.params
  try {
    const snapshot = await getTokenSnapshot(address)
    return Response.json(snapshot, {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" },
    })
  } catch (error) {
    const status = error instanceof MarketDataError ? error.status : 500
    const message = error instanceof MarketDataError ? error.message : "Unexpected error loading market data."
    return Response.json({ error: message }, { status })
  }
}
