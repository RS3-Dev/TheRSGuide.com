'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Rows } from '@/components/mdx/kit'
import { LeaguesPassiveList, type LeaguesPassive } from '@/components/mdx/leagues-passive-list'
import { PickerBlessingDetailsDrawer } from '@/pages/picks/components/PickerBlessingDetailsDrawer'

import blessingData from '@/data/leagues-ii/blessings.json'

type BlessingItem = {
  name: string
  tagline: string
  path: string
  tier: number
  image?: string
  effects: string[]
  notes: string[]
}

type BlessingDisplayProps = {
  tier: number
  tasks?: number
}

/** One row per blessing. The whole row opens its details. */
function BlessingList({ blessings, onView }: { blessings: BlessingItem[]; onView: (blessing: BlessingItem) => void }) {
  return (
    <Card>
      <Rows>
        {blessings.map((blessing) => (
          <div key={blessing.name} role="listitem">
            <button
              type="button"
              onClick={() => onView(blessing)}
              className="group flex w-full cursor-pointer items-center gap-4 px-4 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              {blessing.image && <img src={blessing.image} alt="" className="m-0 size-16 shrink-0 object-contain" />}
              <span className="min-w-0 flex-1">
                <span className="block text-ui font-bold">{blessing.name}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-meta text-muted-foreground">
                  <span aria-hidden className="size-2.5 rounded-[2px]" style={{ backgroundColor: `var(--leagues-${blessing.path.toLowerCase()})` }} />
                  {blessing.path}
                </span>
                <span className="mt-0.5 block text-ui leading-snug text-muted-foreground">{blessing.tagline}</span>
              </span>
              <span className="hidden shrink-0 text-meta text-primary group-hover:underline sm:inline">View Details</span>
            </button>
          </div>
        ))}
      </Rows>
    </Card>
  )
}

function BlessingDisplay({ tier, tasks }: BlessingDisplayProps) {
  const blessings = blessingData.Blessings.filter((blessing) => blessing.tier === tier) as BlessingItem[]
  const passives = (blessingData.Passives.find((entry) => entry.tier === tier)?.effects ?? []) as LeaguesPassive[]
  
      const [selectedBlessing, setSelectedBlessing] = useState<BlessingItem | null>(null);

  if (tier === 0 && blessings.length === 0) return null

  return (
        <section data-ui>
            {tier === 0 ? (
                <>
                    <h2>Unsorted Blessings</h2>
                    <span>These blessings have not had their tiers announced yet.</span>
                </>
            ) : (
                <div className="mb-4 flex items-baseline gap-3">
                    <h2 className="font-display text-xl">Tier {tier}</h2>
                    { tasks !== undefined && tasks > 0 && (
                        <span className="text-muted-foreground">{tasks} {tasks === 1 ? 'task' : 'tasks'}</span>
                    )}
                </div>
            )}

            { passives.length > 0 && (
                <div className="mb-4">
                    <div className="mb-2 text-ui font-bold">Passives</div>
                    <LeaguesPassiveList passives={passives} />
                </div>
            )}
            
            { blessings.length === 0 && tier !== 0 ? (
                <div>
                    <div className="rounded-lg border bg-card px-4 py-3 text-ui">Blessings have not been confirmed for this tier yet. Check back soon!</div>
                </div>
            ) : (
                <BlessingList blessings={blessings} onView={setSelectedBlessing} />
            )}
            
            <PickerBlessingDetailsDrawer
                blessing={selectedBlessing ?? null}
                onOpenChange={(open) => {
                    if (!open) setSelectedBlessing(null)
                }}
            />
        </section>
  )
}

export { BlessingDisplay }
export type { BlessingDisplayProps, BlessingItem }
