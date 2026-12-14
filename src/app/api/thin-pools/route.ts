import { connection } from "next/server"
import { thinPools } from "@/lib/market/gecko"

export async function GET() {
  await connection()
  try {
    return Response.json(await thinPools())
  } catch {
    return Response.json({ error: "New pools unavailable." }, { status: 502 })
  }
}
