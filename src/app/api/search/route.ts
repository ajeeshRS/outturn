import type { NextRequest } from "next/server"

import { searchTokens } from "@/lib/market/gecko"
import { MarketDataError } from "@/lib/market/types"

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q") ?? ""
  try {
    const results = await searchTokens(query)
    return Response.json({ results })
  } catch (error) {
    const status = error instanceof MarketDataError ? error.status : 500
    const message = error instanceof MarketDataError ? error.message : "Search failed."
    return Response.json({ error: message, results: [] }, { status })
  }
}
