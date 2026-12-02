import { Link } from "react-router"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { guideCatalog, type Doc } from "@/lib/content"
import { cn } from "@/lib/utils"

const pagerLinkClassName =
  "group/pager flex min-h-16 items-center gap-3 rounded-lg border bg-card px-4 py-3 transition-colors hover:border-primary hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground [&>svg]:transition-colors hover:[&>svg]:text-primary"

function PagerLabel({ children }: { children: string }) {
  return (
    <small className="block text-xs font-bold tracking-[.08em] text-muted-foreground uppercase">
      {children}
    </small>
  )
}

function GuidePagination({ doc }: { doc: Doc }) {
  const { previous, next } = guideCatalog.adjacent(doc)

  return (
    <nav aria-label="Guide pagination" className="grid grid-cols-2 gap-4 pt-6 max-[521px]:grid-cols-1">
      {previous ? (
        <Link className={pagerLinkClassName} to={previous.path} rel="prev">
          <ChevronLeft aria-hidden="true" />
          <span className="min-w-0">
            <PagerLabel>Previous</PagerLabel>
            <span className="font-bold text-foreground">{previous.title}</span>
          </span>
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
      {next && (
        <Link
          className={cn(pagerLinkClassName, "justify-end text-right max-[521px]:col-start-1")}
          to={next.path}
          rel="next"
        >
          <span className="min-w-0">
            <PagerLabel>Next</PagerLabel>
            <span className="font-bold text-foreground">{next.title}</span>
          </span>
          <ChevronRight aria-hidden="true" />
        </Link>
      )}
    </nav>
  )
}

export { GuidePagination }
