import type { RelicItem } from '@/components/mdx/relic-display'
import { PickerDetailsDrawer } from './PickerDetailsDrawer'

type PickerRelicDetailsDrawerProps = {
  onOpenChange: (open: boolean) => void
  relic: RelicItem | null
  tier?: number
}

export function PickerRelicDetailsDrawer({
  onOpenChange,
  relic,
  tier,
}: PickerRelicDetailsDrawerProps) {
  return (
    <PickerDetailsDrawer
      closeLabel="Close relic details"
      item={relic}
      onOpenChange={onOpenChange}
      subtitle={relic ? `Tier ${tier ?? relic.tier} relic` : ''}
    >
      {relic && relic.skillSolves.length > 0 && (
        <section className="mt-6 border-t pt-5">
          <h3 className="m-0 text-ui font-bold">Skill solves</h3>
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-x-6 gap-y-3 p-0">
            {relic.skillSolves.map((solve) => (
              <li className="flex items-center gap-2 text-ui font-semibold" key={`${relic.name}-${solve.skill}`}>
                <img alt={solve.skill} className="size-6 object-contain" src={`/skills/${solve.skill}.png`} />
                {solve.grade}
              </li>
            ))}
          </ul>
        </section>
      )}
    </PickerDetailsDrawer>
  )
}
