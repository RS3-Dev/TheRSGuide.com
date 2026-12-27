import type { ReactNode } from "react"
import { Link } from "react-router"
import { ChevronRight } from "lucide-react"

import { useGuideNavigation } from "@/components/guides/use-guide-navigation"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { GuideNavigationNodeModel } from "@/lib/guide-navigation"
import { cn } from "@/lib/utils"

type Navigation = ReturnType<typeof useGuideNavigation>

const rowClassName =
  "flex min-h-8 min-w-0 flex-1 items-center rounded-sm px-2.5 py-1 text-ui leading-snug outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring pointer-coarse:min-h-11"

const branchLabel = (open: boolean, label: string) =>
  `${open ? "Collapse" : "Expand"} ${label}`

/**
 * A page with pages beneath it. The name opens the page and the chevron opens
 * the list, so the page never has to appear a second time inside its own list.
 */
function Branch({
  label,
  path,
  active,
  open,
  onOpenChange,
  onNavigate,
  section = false,
  children,
}: {
  label: string
  path: string | null
  active: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate?: () => void
  section?: boolean
  children: ReactNode
}) {
  const labelClassName = cn(
    rowClassName,
    section ? "font-bold text-sidebar-foreground" : "text-sidebar-muted-foreground",
    active && "bg-sidebar-accent font-semibold text-sidebar-primary hover:text-sidebar-primary"
  )

  return (
    <Collapsible asChild open={open} onOpenChange={onOpenChange}>
      <li>
        <div className="flex items-center gap-0.5">
          {path ? (
            <Link
              to={path}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={labelClassName}
            >
              {label}
            </Link>
          ) : (
            <span className={cn(labelClassName, "hover:bg-transparent")}>{label}</span>
          )}
          <CollapsibleTrigger
            aria-label={branchLabel(open, label)}
            className="grid size-8 shrink-0 place-items-center rounded-sm text-sidebar-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring pointer-coarse:size-11"
          >
            <ChevronRight
              aria-hidden="true"
              className={cn("size-4 transition-transform", open && "rotate-90")}
            />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent>
          <ul className={cn("m-0 list-none p-0", !section && "pl-3")}>{children}</ul>
        </CollapsibleContent>
      </li>
    </Collapsible>
  )
}

function Nodes({
  nodes,
  navigation,
  onNavigate,
}: {
  nodes: readonly GuideNavigationNodeModel[]
  navigation: Navigation
  onNavigate?: () => void
}) {
  return nodes.map((node) =>
    node.children.length ? (
      <Branch
        key={node.key}
        label={node.label}
        path={node.path}
        active={node.active}
        open={node.open}
        onOpenChange={(open) => navigation.setOpen(node.key, open)}
        onNavigate={onNavigate}
      >
        <Nodes nodes={node.children} navigation={navigation} onNavigate={onNavigate} />
      </Branch>
    ) : (
      <li key={node.key} className="flex">
        <Link
          to={node.path}
          onClick={onNavigate}
          aria-current={node.active ? "page" : undefined}
          className={cn(
            rowClassName,
            node.active
              ? "bg-sidebar-accent font-semibold text-sidebar-primary hover:text-sidebar-primary"
              : "text-sidebar-muted-foreground"
          )}
        >
          {node.title}
        </Link>
      </li>
    )
  )
}

/** The guide tree, shared by the desktop sidebar and the mobile menu. */
function GuideNavigation({
  className,
  onNavigate,
}: {
  className?: string
  onNavigate?: () => void
}) {
  const navigation = useGuideNavigation()

  return (
    <nav className={className} aria-label="Guide navigation">
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {navigation.sections.map((section) => (
          <Branch
            key={section.key}
            section
            label={section.label}
            path={section.index?.path ?? null}
            active={section.index?.active ?? false}
            open={section.open}
            onOpenChange={(open) => navigation.setOpen(section.key, open)}
            onNavigate={onNavigate}
          >
            <Nodes nodes={section.nodes} navigation={navigation} onNavigate={onNavigate} />
          </Branch>
        ))}
      </ul>
    </nav>
  )
}

export { GuideNavigation }
