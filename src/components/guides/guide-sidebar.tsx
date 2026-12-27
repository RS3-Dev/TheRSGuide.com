import { GuideNavigation } from "@/components/guides/guide-navigation"
import { SiteSettingsButton } from "@/components/settings/site-settings-provider"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

function GuideSidebar() {
  return (
    <Sidebar
      collapsible="offcanvas"
      className="top-16 bottom-auto h-[calc(100svh-4rem)]"
    >
      <SidebarContent className="overflow-hidden">
        <ScrollArea
          className="h-full min-h-0"
          thumbClassName="bg-[color-mix(in_oklch,var(--sidebar-muted-foreground)_55%,transparent)]"
        >
          <GuideNavigation className="px-3 pt-5 pb-8" />
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter className="flex-row items-center justify-between border-t border-sidebar-border px-3 py-2">
        <SidebarTrigger
          size="icon"
          className="text-sidebar-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
          aria-label="Collapse guide sidebar"
          title="Collapse sidebar"
        />
        <SiteSettingsButton
          className="text-sidebar-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
          label="Open site settings"
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

/** Sits where the collapse button was, so the toggle never moves. */
function GuideSidebarExpandTrigger() {
  const { isMobile, state } = useSidebar()
  if (isMobile || state !== "collapsed") return null

  return (
    <SidebarTrigger
      size="icon"
      variant="outline"
      className="fixed bottom-2 left-3 z-6 bg-background dark:bg-background"
      aria-label="Expand guide sidebar"
      title="Expand sidebar"
    />
  )
}

export { GuideSidebar, GuideSidebarExpandTrigger }
