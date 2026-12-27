import type { ComponentProps, ReactNode } from 'react'
import { Check, Circle, ExternalLink, X } from 'lucide-react'

import { usePlayerLookup, type UsePlayerLookupOptions } from '@/components/player/use-player-lookup'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/*
 * The shared parts guide components are built from. Pair them with Card,
 * Button, Tabs, TableFrame and Checkbox from components/ui. The rules behind
 * them are in docs/design-system.md, and /design-system (dev server only)
 * shows every component that uses them.
 */

/** Title above a group of rows inside a Card. */
export function GroupTitle({ className, ...props }: ComponentProps<'h4'>) {
  return <h4 className={cn('m-0 font-sans text-ui font-bold text-foreground', className)} {...props} />
}

/** Rows separated by a hairline. Use instead of a bordered box per item. */
export function Rows({ className, ...props }: ComponentProps<'div'>) {
  return <div role="list" className={cn('divide-y divide-border', className)} {...props} />
}

/** Clickable line in a dense list, such as a quest or skill requirement. */
export const listRowClassName =
  'flex min-h-8 w-full items-center gap-2.5 rounded-sm px-2 py-1 text-left text-ui leading-snug text-foreground no-underline transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring'

/** Met, or still to do. The only place green marks a requirement. */
export function StatusIcon({ met }: { met: boolean }) {
  return met
    ? <Check aria-hidden="true" className="size-4 shrink-0 text-success" strokeWidth={2.5} />
    : <Circle aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground/70" />
}

/** Short word beside a row's title, coloured by meaning. No box or pill. */
export function Status({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'current' | 'done'
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-meta font-semibold whitespace-nowrap',
        tone === 'neutral' && 'text-muted-foreground',
        tone === 'current' && 'text-primary',
        tone === 'done' && 'text-success',
      )}
    >
      {tone === 'done' && <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />}
      {children}
    </span>
  )
}

/** Marks a link that leaves the site. */
export function ExternalMark({ className }: { className?: string }) {
  return <ExternalLink aria-hidden="true" className={cn('size-3.5 shrink-0 text-muted-foreground', className)} />
}

/** Username lookup shared by every component that reads a player's stats. */
export function PlayerLookupField(options: UsePlayerLookupOptions) {
  const { value, changeValue, submit, loading, status } = usePlayerLookup(options)

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex w-full gap-2 sm:w-auto">
        <Input
          aria-label="RuneScape username"
          placeholder="Load your stats..."
          value={value}
          onChange={(event) => changeValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            submit()
          }}
          disabled={loading}
          maxLength={15}
          className="sm:w-52"
        />
        <Button type="button" variant="outline" onClick={submit} disabled={!value.trim() || loading}>
          {loading ? 'Loading…' : 'Search'}
        </Button>
      </div>
      <span aria-live="polite">
        {status?.kind === 'success' && <Status tone="done">{status.label}</Status>}
        {status?.kind === 'error' && (
          <span className="inline-flex items-center gap-1 text-meta font-semibold text-destructive">
            <X aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
            {status.label}
          </span>
        )}
      </span>
    </div>
  )
}
