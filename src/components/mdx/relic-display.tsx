'use client';

import { useState } from 'react';
import relicData from '@/data/leagues-ii/relics.json';
import { Card } from '@/components/ui/card'
import { Rows } from '@/components/mdx/kit'
import { LeaguesPassiveList, type LeaguesPassive } from '@/components/mdx/leagues-passive-list'
import { PickerRelicDetailsDrawer } from '@/pages/picks/components/PickerRelicDetailsDrawer'


interface RelicItem {
  name: string;
  tagline: string;
  tier: number;
  slot: number;
  image: string;
  effects: string[];
  notes: string[];
  skillSolves: SkillSolves[];
}

interface RelicDisplayProps {
    tier: number;
    points: number;
}

interface SkillSolves {
    skill: string;
    grade: string;
}

/** One row per relic. The whole row opens its details. */
function RelicList({ relics, onView }: { relics: RelicItem[]; onView: (relic: RelicItem) => void }) {
  return (
    <Card>
      <Rows>
        {relics.map((relic) => (
          <div key={relic.name} role="listitem">
            <button
              type="button"
              onClick={() => onView(relic)}
              className="group flex w-full cursor-pointer items-center gap-4 px-4 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <img src={relic.image} alt="" className="m-0 size-16 shrink-0 object-contain" />
              <span className="min-w-0 flex-1">
                <span className="block text-ui font-bold">{relic.name}</span>
                <span className="mt-0.5 block text-ui leading-snug text-muted-foreground">{relic.tagline}</span>
              </span>
              <span className="hidden shrink-0 text-meta text-primary group-hover:underline sm:inline">View Details</span>
            </button>
          </div>
        ))}
      </Rows>
    </Card>
  )
}

function RelicDisplay({ tier, points }: RelicDisplayProps) {

    const relics = relicData.Relics
      .filter((relic) => relic.tier === tier)
      .sort((left, right) => left.slot - right.slot) as RelicItem[]
    const passives = (relicData.Passives.find((entry) => entry.tier === tier)?.effects ?? []) as LeaguesPassive[]

    const [selectedRelic, setSelectedRelic] = useState<RelicItem | null>(null);

    if (relics.length === 0 && tier === 0) return null;

      return (
        <section data-ui>
            {tier === 0 ? (
                <>
                    <h2>Unsorted Relics</h2>
                    <span>These relics have not had their tiers announced yet.</span>
                </>
            ) : (
                <div className="mb-4 flex items-baseline gap-3">
                    <h2 className="font-display text-xl">Tier {tier}</h2>
                    { points !== undefined && points > 0 && (
                        <span className="text-muted-foreground">{points} points</span>
                    )}
                </div>
            )}

            { passives.length > 0 && (
                <div className="mb-4">
                    <div className="mb-2 text-ui font-bold">Passives</div>
                    <LeaguesPassiveList passives={passives} />
                </div>
            )}

            { relics.length === 0 && tier !== 0 ? (
                <div>
                    <div className="rounded-lg border bg-card px-4 py-3 text-ui">Relics have not been confirmed for this tier yet. Check back soon!</div>
                </div>
            ) : (
                <RelicList relics={relics} onView={setSelectedRelic} />
            )}

            <PickerRelicDetailsDrawer
                relic={selectedRelic ?? null}
                tier={selectedRelic?.tier}
                onOpenChange={(open) => {
                    if (!open) setSelectedRelic(null)
                }}
            />
        </section>
      );
};

export { RelicDisplay };
export type { RelicDisplayProps, RelicItem };
