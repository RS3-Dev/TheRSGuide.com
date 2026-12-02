import * as React from "react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

type SlotProps<T extends keyof React.JSX.IntrinsicElements> =
  React.ComponentProps<T> & { asChild?: boolean }

/**
 * Bordered surface used by guide components (quest requirements, data tables,
 * trackers, doc cards). Colors and radius come from the theme tokens in
 * src/index.css; don't restyle borders/backgrounds per component.
 */
function Card({ className, asChild, ...props }: SlotProps<"div">) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="card"
      className={cn(
        "overflow-hidden rounded-lg border bg-card text-card-foreground",
        className
      )}
      {...props}
    />
  )
}

/** Title row of a Card. Use asChild to make the whole row a link or button. */
function CardHeader({ className, asChild, ...props }: SlotProps<"div">) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="card-header"
      className={cn(
        "flex w-full items-center justify-between gap-3 border-b bg-muted/50 px-4 py-3 text-left",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, asChild, ...props }: SlotProps<"div">) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp
      data-slot="card-title"
      className={cn("text-[.9375rem] font-bold text-foreground", className)}
      {...props}
    />
  )
}

function CardContent({ className, asChild, ...props }: SlotProps<"div">) {
  const Comp = asChild ? Slot.Root : "div"
  return (
    <Comp data-slot="card-content" className={cn("p-4", className)} {...props} />
  )
}

export { Card, CardContent, CardHeader, CardTitle }
