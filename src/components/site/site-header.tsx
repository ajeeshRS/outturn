"use client"

import { ArrowRight, Menu, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

const links = [["/", "Overview"], ["/calculator", "Calculator"], ["/pools", "Pools"], ["/method", "Method"]]

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2 whitespace-nowrap">
      <svg width="36" height="32" viewBox="0 0 36 32" fill="none" aria-hidden>
        {[0, 1, 2].map(i => <ellipse key={i} cx="18" cy="16" rx={17-i*1.3} ry={8+i*2}
          transform={`rotate(${-36+i*12} 18 16)`} stroke="currentColor" strokeWidth="1.5" />)}
      </svg>
      <span className="editorial text-[1.6rem] tracking-[-.045em] pt-1">Round-Trip Cost</span>
    </Link>
  )
}

export function SiteHeader() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    header.current?.querySelector<HTMLAnchorElement>("nav a")?.focus()
    const dismiss = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", dismiss)
    return () => document.removeEventListener("pointerdown", dismiss)
  }, [open])
  const inApp = path === "/calculator"
  return (
    <header ref={header} className="relative z-20 border-b border-border" onKeyDown={e => {
      if (e.key === "Escape" && open) { setOpen(false); trigger.current?.focus() }
    }} onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <div className="page-container flex h-18 items-center justify-between gap-2" onClick={e => {
        if ((e.target as Element).closest("a")) setOpen(false)
      }}>
        <Wordmark />
        <nav aria-label="Main" id="site-nav" className={`site-nav ${open ? "expanded" : ""}`}>
          {links.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined}>{label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href={inApp ? "/pools" : "/calculator"} className="pill small">
            {inApp ? "Find pools" : "Open app"} <ArrowRight size={15} />
          </Link>
          <button ref={trigger} className="cursor-pointer p-2 md:hidden" aria-label="Navigation menu" aria-expanded={open}
            aria-controls="site-nav" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return <footer className="border-t border-border">
    <div className="page-container flex flex-wrap items-center justify-between gap-6 py-10">
      <Wordmark />
      <span className="type-body-sm text-muted-foreground">Estimates only. No wallet required. No trades executed.</span>
      <a className="micro-link" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API ↗</a>
    </div>
  </footer>
}
