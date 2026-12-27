/* eslint-disable react-refresh/only-export-components -- MDX rendering policy intentionally shares one deep module. */
import { Children, cloneElement, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from "react"
import { Link } from "react-router"
import { ArrowRight, ExternalLink, Info, Lightbulb, TriangleAlert } from "lucide-react"
import Zoom from "react-medium-image-zoom"

import { TableFrame } from "@/components/ui/table"
import { cn } from "@/lib/utils"

function SmartLink({
  href = "",
  className,
  children,
  ...props
}: ComponentProps<"a">) {
  const linkClassName = cn(
    "text-primary underline decoration-[color-mix(in_oklch,var(--primary)_35%,transparent)] underline-offset-[3px] hover:decoration-primary",
    className
  )

  if (href.startsWith("/")) {
    return (
      <Link to={href} className={linkClassName} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      className={linkClassName}
      {...props}
    >
      {children}
    </a>
  )
}

function ProseImage({ className, ...props }: ComponentProps<"img">) {
  if (!props.src) return null
  return (
    <Zoom wrapElement="span">
      <img
        loading="lazy"
        className={cn("h-auto max-w-full", className)}
        {...props}
      />
    </Zoom>
  )
}

function ProseHeading1({ className, ...props }: ComponentProps<"h1">) {
  return (
    <h1
      className={cn(
        "mt-[3.8rem] scroll-mt-[5.5rem] font-display text-[2.25rem] leading-[1.15] font-semibold text-balance",
        className
      )}
      {...props}
    />
  )
}

function ProseHeading2({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "mt-[3.3rem] scroll-mt-[5.5rem] font-display text-[1.75rem] leading-[1.25]",
        className
      )}
      {...props}
    />
  )
}

function ProseHeading3({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      className={cn(
        "mt-[2.4rem] scroll-mt-[5.5rem] font-display text-xl leading-[1.25]",
        className
      )}
      {...props}
    />
  )
}

function ProseHeading4({ className, ...props }: ComponentProps<"h4">) {
  return (
    <h4
      className={cn(
        "scroll-mt-[5.5rem] font-display leading-[1.25]",
        className
      )}
      {...props}
    />
  )
}

function ProseCode({ className, ...props }: ComponentProps<"code">) {
  return (
    <code
      className={cn(
        "rounded-sm bg-muted px-[.35rem] py-[.15rem] text-[.875em]",
        className
      )}
      {...props}
    />
  )
}

function ProsePre({ className, ...props }: ComponentProps<"pre">) {
  return (
    <pre
      className={cn("overflow-x-auto rounded-lg border bg-card p-4", className)}
      {...props}
    />
  )
}

function ProseBlockquote({
  className,
  ...props
}: ComponentProps<"blockquote">) {
  return (
    <blockquote
      className={cn(
        "ml-0 rounded-r-lg border-l-4 border-primary bg-primary/[.07] px-5 py-3 text-foreground [&>:first-child]:mt-0 [&>:last-child]:mb-0",
        className
      )}
      {...props}
    />
  )
}

/** Markdown tables share the TableScroll frame (styled in src/index.css). */
function ProseTable(props: ComponentProps<"table">) {
  return (
    <TableFrame>
      <table {...props} />
    </TableFrame>
  )
}

type TableNodeProps = {
  children?: ReactNode
  colSpan?: number
  "data-nowrap"?: boolean
}

function applyColumnWrapping(children: ReactNode, nowrapColumns: ReadonlySet<number>): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child
    const element = child as ReactElement<TableNodeProps>
    if (element.type === "tr") {
      let column = 1
      return cloneElement(element, {}, Children.map(element.props.children, (cell) => {
        if (!isValidElement(cell)) return cell
        const tableCell = cell as ReactElement<TableNodeProps>
        const span = tableCell.props.colSpan ?? 1
        const nowrap = Array.from({ length: span }, (_, offset) => column + offset)
          .every((index) => nowrapColumns.has(index))
        column += span
        return cloneElement(tableCell, { "data-nowrap": nowrap || undefined })
      }))
    }
    return cloneElement(element, {}, applyColumnWrapping(element.props.children, nowrapColumns))
  })
}

type TableScrollProps = ComponentProps<"div"> & {
  /** One-based column numbers whose headers and cells should stay on one line. */
  nowrapColumns?: readonly number[]
}

function TableScroll({ children, nowrapColumns = [], ...props }: TableScrollProps) {
  return (
    <TableFrame {...props}>
      {nowrapColumns.length ? applyColumnWrapping(children, new Set(nowrapColumns)) : children}
    </TableFrame>
  )
}

type CalloutType = "note" | "tip" | "warning"

const calloutVariants: Record<
  CalloutType,
  { label: string; icon: typeof Info; frame: string; accent: string }
> = {
  note: {
    label: "Note",
    icon: Info,
    frame: "border-primary/30 border-l-primary bg-primary/[.07]",
    accent: "text-primary",
  },
  tip: {
    label: "Tip",
    icon: Lightbulb,
    frame: "border-success/30 border-l-success bg-success/[.08]",
    accent: "text-success",
  },
  warning: {
    label: "Warning",
    icon: TriangleAlert,
    frame: "border-warning/30 border-l-warning bg-warning/[.08]",
    accent: "text-warning",
  },
}

/** Highlighted aside for hints, notes and warnings inside guides. */
function Callout({
  type = "note",
  title,
  children,
}: {
  type?: CalloutType
  title?: string
  children?: ReactNode
}) {
  const variant = calloutVariants[type] ?? calloutVariants.note
  const Icon = variant.icon

  return (
    <aside
      data-slot="callout"
      data-type={type}
      className={cn(
        "flex gap-3 rounded-lg border border-l-4 px-4 py-3",
        variant.frame
      )}
    >
      <Icon
        className={cn("mt-[.3rem] size-4 shrink-0", variant.accent)}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        <div className={cn("mb-1 font-bold", variant.accent)}>
          {title ?? variant.label}
        </div>
        {children}
      </div>
    </aside>
  )
}

function ProseUnorderedList({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul className={cn("list-disc pl-[1.4rem]", className)} {...props} />
  )
}

function ProseOrderedList({ className, ...props }: ComponentProps<"ol">) {
  return (
    <ol className={cn("list-decimal pl-[1.4rem]", className)} {...props} />
  )
}

function ProseListItem({ className, ...props }: ComponentProps<"li">) {
  return <li className={cn("my-[.35rem]", className)} {...props} />
}

function DocCard({
  title,
  href,
  children,
}: {
  title?: string
  href?: string
  children?: ReactNode
}) {
  const content = (
    <>
      <div className="font-bold">{title ?? children}</div>
      {href &&
        (href.startsWith("http") ? (
          <ExternalLink className="size-4 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <ArrowRight
            className="size-4 shrink-0 text-primary transition-transform duration-150 group-hover/doc-card:translate-x-0.5"
            aria-hidden="true"
          />
        ))}
    </>
  )
  const className =
    "group/doc-card flex min-h-20 items-center justify-between gap-4 rounded-lg border bg-card p-4 text-foreground no-underline transition-colors duration-150 hover:border-primary hover:bg-muted/50"

  return href ? (
    <SmartLink href={href} className={className}>
      {content}
    </SmartLink>
  ) : (
    <div className={cn(className, "text-foreground")}>{content}</div>
  )
}

function Cards({ children }: { children?: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 max-[768px]:grid-cols-1">
      {children}
    </div>
  )
}

const proseComponents = {
  a: SmartLink,
  img: ProseImage,
  h1: ProseHeading1,
  h2: ProseHeading2,
  h3: ProseHeading3,
  h4: ProseHeading4,
  code: ProseCode,
  pre: ProsePre,
  blockquote: ProseBlockquote,
  table: ProseTable,
  ul: ProseUnorderedList,
  ol: ProseOrderedList,
  li: ProseListItem,
}

// Reading rhythm for long-form guide text:
// - 17px body with a 1.75 line height for comfortable long passages.
// - Direct children get block spacing; sibling text blocks nested in layout
//   wrappers (SplitContent columns, etc.) get the same gap so paragraphs never
//   collapse into one wall of text.
// - Running text is capped near 70 characters per line, even when the column
//   is wider (collapsed sidebar, pages without a table of contents).
// Elements marked data-ui lay out their own text and lists.
const proseFlowClassName =
  "text-[1.0625rem] leading-[1.75] [&>:not([data-prose-header])]:my-[1.15rem] [&_:is(p,ul,ol,blockquote)+:is(p,ul,ol,blockquote):not(:where([data-ui]_*))]:mt-[1.15rem] [&_:is(p,ul,ol,blockquote):not(:where([data-ui]_*))]:max-w-[70ch]"

export {
  Callout,
  Cards,
  DocCard,
  ProseBlockquote,
  ProseCode,
  ProseHeading1,
  ProseHeading2,
  ProseHeading3,
  ProseHeading4,
  ProseImage,
  ProseListItem,
  ProseOrderedList,
  ProsePre,
  ProseTable,
  ProseUnorderedList,
  SmartLink,
  TableScroll,
  proseComponents,
  proseFlowClassName,
}
