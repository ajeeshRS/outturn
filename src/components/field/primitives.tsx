import { ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import type * as React from "react"

/** Mono, uppercase, widely tracked label. Brackets mark a section's "chapter". */
export function Eyebrow({
  children,
  bracket = false,
  icon: Icon,
  className,
  ...props
}: React.ComponentProps<"span"> & { bracket?: boolean; icon?: LucideIcon }) {
  return (
    <span
      className={cn("type-eyebrow inline-flex items-center gap-2 text-muted-foreground", className)}
      {...props}
    >
      {Icon ? <Icon aria-hidden className="size-3.5 shrink-0 text-primary" strokeWidth={1.75} /> : null}
      {bracket ? (
        <span>
          <span aria-hidden className="text-subtle-foreground">[</span>
          {children}
          <span aria-hidden className="text-subtle-foreground">]</span>
        </span>
      ) : (
        children
      )}
    </span>
  )
}

/** Small solid label — sand by default, tight radius. */
export function Tag({
  children,
  tone = "sand",
  className,
  ...props
}: React.ComponentProps<"span"> & { tone?: "sand" | "lime" | "muted" | "sun" | "clay" }) {
  return (
    <span
      className={cn(
        "type-micro inline-flex shrink-0 items-center gap-1 rounded-xs px-1.5 py-[0.3rem] leading-none",
        tone === "sand" && "bg-sand text-ink",
        tone === "lime" && "bg-lime text-ink",
        tone === "sun" && "bg-sun text-ink",
        tone === "clay" && "bg-clay text-ink",
        tone === "muted" && "bg-foreground/[0.07] text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}

/**
 * Text link whose arrow is swapped on hover: the resting arrow leaves to the
 * right while a fresh one slides in from the left.
 */
export function ArrowLink({
  children,
  external = false,
  className,
  ...props
}: React.ComponentProps<"a"> & { external?: boolean }) {
  const Icon = external ? ArrowUpRight : ArrowRight
  return (
    <a
      className={cn(
        "group/link type-button inline-flex items-center gap-1.5 text-foreground transition-colors duration-(--duration-slow) ease-(--ease-out) hover:text-primary",
        className,
      )}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    >
      <span>{children}</span>
      <span aria-hidden className="relative inline-block size-3.5 overflow-hidden">
        <Icon
          strokeWidth={2}
          className={cn(
            "absolute inset-0 size-3.5 transition-[translate,opacity] duration-(--duration-base) ease-(--ease-out-strong)",
            external
              ? "group-hover/link:translate-x-full group-hover/link:-translate-y-full group-hover/link:opacity-0"
              : "group-hover/link:translate-x-full group-hover/link:opacity-0",
          )}
        />
        <Icon
          strokeWidth={2}
          className={cn(
            "absolute inset-0 size-3.5 opacity-0 transition-[translate,opacity] duration-(--duration-base) ease-(--ease-out-strong) group-hover/link:translate-x-0 group-hover/link:translate-y-0 group-hover/link:opacity-100",
            external ? "-translate-x-full translate-y-full" : "-translate-x-full",
          )}
        />
      </span>
    </a>
  )
}

/** Pulsing dot that marks live data. */
export function LiveDot({ className, tone = "lime" }: { className?: string; tone?: "lime" | "sun" | "clay" }) {
  const color = tone === "lime" ? "bg-lime" : tone === "sun" ? "bg-sun" : "bg-clay"
  return (
    <span aria-hidden className={cn("relative inline-flex size-2 shrink-0", className)}>
      <span className={cn("absolute inset-0 rounded-full motion-safe:animate-live-ping", color)} />
      <span className={cn("relative inline-flex size-2 rounded-full", color)} />
    </span>
  )
}

/** The system's one decorative line: a 2.5px-dash hairline used as a connector. */
export function DashedRule({ className }: { className?: string }) {
  return <span aria-hidden className={cn("rule-dashed block w-full text-border-strong", className)} />
}

/** Card surface: raised ink with a hairline border. */
export function Panel({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("relative rounded-xl border border-border bg-card text-card-foreground", className)}
      {...props}
    />
  )
}
