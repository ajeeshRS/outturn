"use client"

import { cn } from "cn"
import { useState } from "react"

export function TokenAvatar({
  src,
  symbol,
  className,
}: {
  src: string | null | undefined
  symbol: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const initials = symbol.replace(/^\$/, "").slice(0, 2).toUpperCase()
  return (
    <span
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-forest text-[0.625rem] font-medium text-sage-200 ring-1 ring-border",
        className,
      )}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote token logos from many CDNs
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden>{initials}</span>
      )}
    </span>
  )
}
