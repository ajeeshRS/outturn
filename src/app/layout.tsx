import type { Metadata, Viewport } from "next"
import { Geist_Mono, Instrument_Sans, Newsreader } from "next/font/google"

import { Providers } from "@/components/providers"

import "./globals.css"

import { SiteFooter, SiteHeader } from "@/components/site/site-header"

const newsreader = Newsreader({ variable: "--font-editorial", subsets: ["latin"], weight: ["400","500"] })

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  axes: ["wdth"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  applicationName: "Outturn",
  title: {
    default: "Outturn — Liquidity intelligence for Solana’s long-tail markets",
    template: "%s · Outturn",
  },
  description:
    "Stress-test exits for long-tail Solana tokens. Estimate trading costs and size a position using CoinGecko pool reserves and recent trades.",
}

export const viewport: Viewport = {
  themeColor: "#0d0e0d",
  colorScheme: "dark",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${newsreader.variable} ${instrument.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers><SiteHeader />{children}<SiteFooter /></Providers>
      </body>
    </html>
  )
}
