import { Rows } from '@/components/mdx/kit'
import { Card } from '@/components/ui/card'
import type { RegionSelection } from '@/lib/picks-state'
import { cn } from '@/lib/utils'
import { REQUIRED_REGION_COUNT } from '../../../../shared/share-contract'

type SelectedRegionListProps = {
  regions: RegionSelection[]
  slots?: number
}

export function SelectedRegionRows({
  regions,
  slots = REQUIRED_REGION_COUNT,
}: SelectedRegionListProps) {
  return (
    <Rows>
      {Array.from({ length: slots }, (_, index) => {
        const region = regions[index]

        return (
          <div className="flex items-center gap-3 px-4 py-2.5 text-ui" key={index} role="listitem">
            <span className="w-4 shrink-0 text-muted-foreground tabular-nums">{index + 1}</span>
            <span
              aria-hidden
              className={cn('size-3.5 shrink-0 rounded-[2px]', !region && 'border border-dashed')}
              style={{ backgroundColor: region?.color }}
            />
            <span className={cn('min-w-0', region ? 'font-semibold' : 'text-muted-foreground')}>
              {region?.name ?? 'Select from map'}
            </span>
          </div>
        )
      })}
    </Rows>
  )
}

export function SelectedRegionList(props: SelectedRegionListProps) {
  return <Card><SelectedRegionRows {...props} /></Card>
}
