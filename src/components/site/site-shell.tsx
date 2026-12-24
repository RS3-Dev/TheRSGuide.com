import type { MouseEvent, PropsWithChildren } from "react"
import { useLocation } from "react-router"

import { FailoverNotice } from "@/components/site/failover-notice"
import { SiteHeader } from "@/components/site/site-header"
import { StagingNotice } from "@/components/site/staging-notice"
import { useLinkPrefetch } from "@/hooks/use-link-prefetch"
import { guideCatalog } from "@/lib/content"

function skipToContent(event: MouseEvent<HTMLAnchorElement>) {
  const target =
    document.getElementById("main-content") ?? document.querySelector("main")
  if (!target) return
  event.preventDefault()
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1")
  target.focus()
}

function SiteShell({ children }: PropsWithChildren) {
  const { pathname } = useLocation()

  useLinkPrefetch()

  const normalizedPathname =
    pathname === "/" ? pathname : pathname.replace(/\/+$/, "")
  const isLandingPage = normalizedPathname === "/"
  const hasGuideSidebar = guideCatalog.documents.some(
    (doc) => doc.path === pathname
  )

  return (
    <>
      <a
        href="#main-content"
        onClick={skipToContent}
        className="sr-only rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        Skip to content
      </a>
      <FailoverNotice />
      <StagingNotice />
      {!isLandingPage && <SiteHeader showSettings={!hasGuideSidebar} />}
      {children}
    </>
  )
}

export { SiteShell }
