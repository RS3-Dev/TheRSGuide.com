import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

type PickerDetails = {
  name: string
  tagline: string
  image?: string
  effects: string[]
  notes: string[]
}

type PickerDetailsDrawerProps = {
  children?: ReactNode
  closeLabel: string
  item: PickerDetails | null
  onOpenChange: (open: boolean) => void
  /** Such as "Tier 3 relic". */
  subtitle: string
}

const listClassName =
  'm-0 mt-3 flex list-disc flex-col gap-2 pl-5 text-ui leading-relaxed marker:text-muted-foreground'

/** Full details for a relic or a blessing. */
export function PickerDetailsDrawer({
  children,
  closeLabel,
  item,
  onOpenChange,
  subtitle,
}: PickerDetailsDrawerProps) {
  return (
    <Drawer direction="bottom" open={Boolean(item)} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[75dvh] overflow-hidden">
        {item && (
          <div className="picker-details-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto w-full max-w-4xl px-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8">
              <DrawerHeader className="flex-row items-center gap-4 px-0 md:gap-5 py-5 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
                {item.image && (
                  <img
                    alt=""
                    aria-hidden
                    className="size-16 shrink-0 object-contain sm:size-20"
                    height={80}
                    src={item.image}
                    width={80}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <DrawerTitle className="font-display text-2xl leading-tight font-semibold">
                    {item.name}
                  </DrawerTitle>
                  <p className="m-0 mt-0.5 text-meta text-muted-foreground">{subtitle}</p>
                  <DrawerDescription className="mt-1.5 text-ui text-foreground">
                    {item.tagline}
                  </DrawerDescription>
                </div>
                <DrawerClose asChild>
                  <Button
                    aria-label={closeLabel}
                    className="self-start"
                    size="icon-lg"
                    type="button"
                    variant="ghost"
                  >
                    <X aria-hidden />
                  </Button>
                </DrawerClose>
              </DrawerHeader>

              <div className="grid gap-6 border-t pt-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
                <section className={cn(!item.notes.length && 'lg:col-span-2')}>
                  <h3 className="m-0 text-ui font-bold">Effects</h3>
                  <ul className={listClassName}>
                    {item.effects.map((effect, index) => <li key={index}>{effect}</li>)}
                  </ul>
                </section>
                {item.notes.length > 0 && (
                  <section>
                    <h3 className="m-0 text-ui font-bold">Notes</h3>
                    <ul className={cn(listClassName, 'text-muted-foreground')}>
                      {item.notes.map((note, index) => <li key={index}>{note}</li>)}
                    </ul>
                  </section>
                )}
              </div>
              {children}
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}
