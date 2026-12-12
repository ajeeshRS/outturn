import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/**
 * Field button: the fill lives on a ::before layer so hover can shrink it
 * (scale .98) without moving the label — the signature "settle" of the system.
 * Press tightens it further for immediate feedback.
 */
const buttonVariants = cva(
  [
    "group/button relative isolate inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md whitespace-nowrap select-none outline-none",
    "type-button transition-[color,opacity] duration-(--duration-slow) ease-(--ease-out)",
    "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:border before:border-transparent",
    "before:transition-[background-color,border-color,scale] before:duration-(--duration-slow) before:ease-(--ease-out)",
    "hover:before:scale-[0.98] active:before:scale-[0.96] active:before:duration-(--duration-instant)",
    "focus-visible:ring-3 focus-visible:ring-ring/60",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "text-primary-foreground before:bg-primary hover:before:bg-lime-bright",
        outline:
          "text-foreground before:border-border-strong before:bg-foreground/[0.03] hover:text-ink hover:before:border-lime hover:before:bg-lime",
        secondary:
          "text-secondary-foreground before:bg-secondary hover:before:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_8%)]",
        ghost: "text-foreground before:bg-foreground/[0.04] hover:before:bg-foreground/[0.08]",
        destructive: "text-destructive before:bg-destructive/12 hover:before:bg-destructive/20",
        link: "text-foreground underline-offset-4 before:hidden hover:underline",
      },
      size: {
        default: "h-10 gap-2 px-4",
        xs: "h-7 gap-1 rounded-sm px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 px-5",
        icon: "size-10",
        "icon-xs": "size-7 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
