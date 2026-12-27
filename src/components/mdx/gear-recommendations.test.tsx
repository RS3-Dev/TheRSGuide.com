// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GearRecommendations } from './gear-recommendations';
import {
  PlayerDataContext,
  type PlayerDataContextValue,
} from '@/components/player/player-data-context';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useGearPrices, type GearPricesState } from '@/lib/gear-prices';
import { gearItemIds, type CombatStyle } from '@/lib/gear-progression';

vi.mock('@/lib/gear-prices', () => ({ useGearPrices: vi.fn() }));

const ready: GearPricesState = {
  status: 'ready',
  prices: new Map(gearItemIds.map((id) => [id, 2_000_000])),
  checkedAt: new Date(2026, 11, 26, 15, 4),
};

const playerContext = (levels?: Record<string, number>): PlayerDataContextValue => ({
  playerData: levels ? { username: 'Tester', totalLevel: 1, skills: [], quests: [] } : null,
  loading: false,
  error: null,
  lastSearch: '',
  searchPlayer: vi.fn(),
  getSkillLevel: (skill) => levels?.[skill.toLowerCase()] ?? null,
  isQuestComplete: () => null,
});

function renderGear(search = '', { style, levels }: { style?: CombatStyle; levels?: Record<string, number> } = {}) {
  return render(
    <MemoryRouter initialEntries={[`/guides/gear-recommendations${search}`]}>
      <PlayerDataContext.Provider value={playerContext(levels)}>
        <TooltipProvider>
          <GearRecommendations style={style} />
        </TooltipProvider>
      </PlayerDataContext.Provider>
    </MemoryRouter>,
  );
}

// Options are list items inside their tier's list item, so the last match is the closest one.
const row = (name: string) => screen.queryAllByRole('listitem').filter((item) => item.textContent?.includes(name)).at(-1);
const tier = (label: string) => screen.getAllByRole('listitem').filter((item) => item.textContent?.startsWith(label));
const options = (container: HTMLElement, label: string) =>
  within(within(container).getByRole('list', { name: label })).getAllByRole('listitem').map((item) => item.textContent);

beforeEach(() => {
  vi.mocked(useGearPrices).mockReset().mockReturnValue(ready);
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('GearRecommendations', () => {
  it('starts on necromancy PvM gear', () => {
    renderGear();
    expect(screen.getByRole('tab', { name: 'Necromancy' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('radio', { name: 'PvM' })).toBeChecked();
    expect(row('Omni Guard')).toBeDefined();
  });

  it('switches style in place', async () => {
    renderGear('?style=melee');
    expect(row('Bandos Armour')).toBeDefined();
    await userEvent.click(screen.getByRole('tab', { name: 'Magic' }));
    expect(row('Bandos Armour')).toBeUndefined();
    expect(row('Subjugation Armour')).toBeDefined();
  });

  it('has no style tabs on a page for one style', () => {
    renderGear('?style=magic', { style: 'melee' });
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(row('Bandos Armour')).toBeDefined();
  });

  it('shows what each upgrade costs', () => {
    renderGear('?style=melee');
    // Five pieces at 2m each.
    expect(row('Torva Armour')).toHaveTextContent('10m');
    expect(row('Ruinous')).toHaveTextContent('Not on GE');
    expect(screen.getByText(/^Live Grand Exchange prices from the RuneScape Wiki, checked at/)).toBeInTheDocument();
  });

  it('says what a price or picture leaves out', () => {
    renderGear('?style=melee');
    expect(row('Barrows Armour')).toHaveTextContent("Dharok's set shown");
    renderGear('?style=ranged&mode=training');
    expect(row('Grey Chinchompa')).toHaveTextContent("Price doesn't include chinchompas");
    expect(row('Offhand Ruinous Crossbow')).not.toHaveTextContent('Price');
  });

  it('says when prices could not be loaded', () => {
    vi.mocked(useGearPrices).mockReturnValue({ status: 'error' });
    renderGear('?style=melee');
    expect(screen.getByText("Grand Exchange prices couldn't be loaded")).toBeInTheDocument();
    expect(screen.queryByText('Not on GE')).not.toBeInTheDocument();
  });

  it('leaves prices out for ironmen', async () => {
    renderGear('?style=melee');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Ironman' }));
    expect(useGearPrices).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText(/Grand Exchange/)).not.toBeInTheDocument();
    expect(screen.queryByText('Not on GE')).not.toBeInTheDocument();
  });

  it('lists the weapons and armour of a tier together', () => {
    renderGear('?style=melee');
    const [t90] = tier('T90');
    expect(options(t90, 'Weapons')).toEqual([
      expect.stringContaining('Ruinous Rapier + Off-hand Ruinous Rapier'),
      expect.stringContaining('or Drygore Longswords'),
    ]);
    expect(options(t90, 'Armour')).toEqual([
      expect.stringContaining('Masterwork Melee Armour'),
      expect.stringContaining('or Malevolent Armour'),
    ]);
    const [t40] = tier('T40');
    expect(within(t40).queryByRole('list', { name: 'Armour' })).not.toBeInTheDocument();
  });

  it('names an item at every tier it comes back at', () => {
    renderGear();
    expect(tier('T80')[0]).toHaveTextContent('Death Guard + Skull Lantern');
    expect(options(tier('T80')[0], 'Armour')).toEqual([
      expect.stringContaining('Deathwarden Armour'),
      expect.stringContaining('or Deathdealer Armour'),
    ]);
  });

  it('shows what endgame swaps replace and what they wait for, once per step', () => {
    renderGear();
    const swap = row('Replaces Hand wrap of the First Necromancer')!;
    expect(options(swap, 'Armour')).toEqual([
      expect.stringContaining('Cinderbane Gloves'),
      expect.stringContaining('Deathtouch Bracelet'),
    ]);
    expect(screen.getAllByText(/^Only after Visage of the First Necromancer/)).toHaveLength(1);
    expect(swap).toHaveTextContent('Only after Visage of the First Necromancer');
  });

  it('shows a loaded player what they still need', () => {
    renderGear('?style=melee', { levels: { attack: 55, strength: 55, defence: 55, constitution: 55 } });
    expect(row('Bandos Armour')).toHaveTextContent('Needs 70 Defence');
    expect(row('Rune Armour')).not.toHaveTextContent('Needs');
  });
});
