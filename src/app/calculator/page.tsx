import { RoundTripApp } from "@/components/round-trip/round-trip-app"

export const metadata = { title: "Round-Trip Cost Calculator" }

export default function Calculator() {
  return <main className="page-container flex-1 pb-16">
    <h1 className="editorial py-8 text-4xl md:text-5xl">Round-Trip Cost</h1>
    <RoundTripApp />
  </main>
}
