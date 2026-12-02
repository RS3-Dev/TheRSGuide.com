import * as React from "react"

import { cn } from "@/lib/utils"

type TableFrameProps = React.ComponentProps<"div"> & {
  /** "flush" drops the frame's border and background for tables inside a Card. */
  variant?: "default" | "flush"
}

/**
 * Scroll container that carries the shared table styling defined in
 * src/index.css ([data-slot="table-frame"]). Wrap raw <table> markup in it.
 */
function TableFrame({ variant = "default", ...props }: TableFrameProps) {
  return (
    <div
      data-slot="table-frame"
      data-variant={variant === "flush" ? "flush" : undefined}
      {...props}
    />
  )
}

function Table({
  className,
  variant,
  ...props
}: React.ComponentProps<"table"> & Pick<TableFrameProps, "variant">) {
  return (
    <TableFrame variant={variant}>
      <table
        data-slot="table"
        className={cn("caption-bottom", className)}
        {...props}
      />
    </TableFrame>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={className}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={className}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableFrame,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
