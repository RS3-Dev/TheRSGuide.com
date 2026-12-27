import { Fragment } from 'react';

import { Rows } from '@/components/mdx/kit';
import { Card } from '@/components/ui/card';

export interface GearItem {
  name: string;
  tier: number;
  ironman?: boolean;
  note?: string;
}

interface TierGroup {
  tier: number;
  items: GearItem[];
}

/** Neighbouring items of the same tier are alternatives, so they share a row. */
const groupItemsByTier = (items: readonly GearItem[]): TierGroup[] => {
  const groups: TierGroup[] = [];

  for (const item of items) {
    const current = groups.at(-1);
    if (current?.tier === item.tier) current.items.push(item);
    else groups.push({ tier: item.tier, items: [item] });
  }

  return groups;
};

/** Upgrade path from the lowest tier to the highest. */
export function GearList({ items }: { items: readonly GearItem[] }) {
  return (
    <Rows>
      {groupItemsByTier(items).map((group, index) => (
        <div
          key={`${group.tier}-${index}`}
          role="listitem"
          className="flex items-baseline gap-4 px-4 py-2.5 text-ui"
        >
          <span className="w-8 shrink-0 text-muted-foreground tabular-nums">T{group.tier}</span>
          <div className="min-w-0 flex-1">
            {group.items.map((item, itemIndex) => (
              <Fragment key={`${item.name}-${itemIndex}`}>
                {itemIndex > 0 && <span className="text-muted-foreground"> or </span>}
                <span className="font-semibold">{item.name}</span>
                {item.note && <span className="text-meta text-muted-foreground"> ({item.note})</span>}
              </Fragment>
            ))}
          </div>
          {group.items.some((item) => item.ironman) && (
            <span className="shrink-0 text-meta text-muted-foreground" title="Ironman friendly">
              {group.items.every((item) => item.ironman)
                ? 'Ironman'
                : `Ironman: ${group.items.filter((item) => item.ironman).map((item) => item.name).join(', ')}`}
            </span>
          )}
        </div>
      ))}
    </Rows>
  );
}

interface GearProgressionProps {
  title: string;
  items: GearItem[];
}

export function GearProgression({ title, items }: GearProgressionProps) {
  return (
    <Card>
      <h3 className="m-0 border-b px-4 py-3 font-sans text-ui font-bold">{title}</h3>
      <GearList items={items} />
    </Card>
  );
}
