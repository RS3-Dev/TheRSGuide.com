import { ArrowRight } from 'lucide-react';
import { Fragment, useMemo } from 'react';
import { useSearchParams } from 'react-router';

import { PlayerSearch } from '@/components/mdx/player-search';
import { usePlayerData } from '@/components/player/player-data-context';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useGearPrices, type GearPricesState } from '@/lib/gear-prices';
import {
  buildGearStages,
  formatPrice,
  formatRequirement,
  gearByStyle,
  gearCategoriesMatch,
  gearImageUrl,
  gearModeLabels,
  gearStyles,
  isPriced,
  parseGearStyle,
  pickPrice,
  pickRequirements,
  replacedPiece,
  unmetRequirements,
  type CombatStyle,
  type GearMode,
  type GearPick,
  type GearPiece,
  type GearSlot,
  type GearStage,
  type GearTrack,
} from '@/lib/gear-progression';
import { cn } from '@/lib/utils';

const pieceOrder: readonly GearSlot[] = ['main', 'offhand', 'head', 'body', 'legs', 'hands', 'feet'];

/** Which side of the spine to sit on. Without room for both, everything is listed next to its tier. */
type Side = 'left' | 'right';

const lineClassName = 'absolute bg-muted-foreground/45';

function ItemIcon({ piece, className }: { piece: GearPiece; className?: string }) {
  return (
    <Tooltip delayDuration={200} disableHoverableContent>
      <TooltipTrigger asChild>
        <img
          src={gearImageUrl(piece.config)}
          alt=""
          width={36}
          height={32}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={cn('m-0 h-8 w-9 shrink-0 object-contain [image-rendering:pixelated] dark:drop-shadow-[0_0_1px_rgb(255_255_255/0.5)]', className)}
        />
      </TooltipTrigger>
      <TooltipContent sideOffset={4} className="pointer-events-none">{piece.name}</TooltipContent>
    </Tooltip>
  );
}

function Price({ pick, prices }: { pick: GearPick; prices: GearPricesState }) {
  if (prices.status === 'loading') {
    return <span aria-hidden="true" className="block h-3 w-10 rounded-sm bg-muted-foreground/25 motion-safe:animate-pulse" />;
  }
  const price = prices.status === 'ready' ? pickPrice(pick, prices.prices) : null;
  if (price === null) return <span className="block text-meta leading-5.5 text-muted-foreground">Not on GE</span>;
  // Thousands, millions and billions look different, so a jump in price shows at a glance.
  return (
    <span
      className={cn(
        'block text-ui leading-snug tabular-nums',
        price < 1e6 ? 'text-muted-foreground' : price < 1e9 ? 'font-semibold' : 'font-extrabold',
      )}
    >
      {formatPrice(price)}
    </span>
  );
}

/** Leads from the join next to the tier to one option. Several options share a bracket. */
function Branch({ index, count, left, short }: { index: number; count: number; left: boolean; short: boolean }) {
  const side = left ? 'right-3.5' : 'left-3.5';
  return (
    <>
      <span aria-hidden="true" className={cn(lineClassName, side, 'top-1/2 hidden h-px @3xl:block', short ? 'w-3.5' : 'w-20')} />
      {count > 1 && (
        <span
          aria-hidden="true"
          className={cn(
            lineClassName,
            side,
            'hidden w-px @3xl:block',
            index === 0 ? 'top-1/2' : 'top-0',
            index === count - 1 ? 'bottom-1/2' : 'bottom-0',
          )}
        />
      )}
      {index > 0 && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-0 z-10 hidden -translate-y-1/2 bg-card px-0.5 text-meta leading-none text-muted-foreground @3xl:block',
            side,
            left ? 'translate-x-1/2' : '-translate-x-1/2',
          )}
        >
          or
        </span>
      )}
    </>
  );
}

/** One thing to buy: price nearest the spine, then its pictures and name. */
function Option({
  pick,
  index,
  count,
  side,
  repeated,
  missing,
  prices,
}: {
  pick: GearPick;
  index: number;
  count: number;
  side: Side;
  /** The tier before has the same item, so the name isn't news. */
  repeated: boolean;
  missing: readonly string[];
  /** Left out for ironmen, who can't buy gear, and when there are none to show. */
  prices?: GearPricesState;
}) {
  const left = side === 'left';
  const pieces = pieceOrder.flatMap((slot) => pick.pieces[slot] ?? []);
  const isSet = pieces.length > 2;
  const details = [
    pick.note,
    pick.exampleSet && `${pick.exampleSet} set shown`,
    prices?.status === 'ready' && !pieces.every(isPriced) && pickPrice(pick, prices.prices) !== null &&
      "Price doesn't include chinchompas",
  ].filter(Boolean);

  return (
    <li
      className={cn(
        'relative m-0 flex min-h-9 flex-row-reverse items-start gap-3 py-1 pl-2 @3xl:items-center @3xl:gap-2',
        isSet ? '@4xl:py-0.5' : '@3xl:py-0.5',
        left ? '@3xl:pr-8 @3xl:pl-0 @3xl:text-right' : '@3xl:flex-row @3xl:pl-8',
      )}
    >
      <Branch index={index} count={count} left={left} short={left || !prices} />
      {prices && (
        <span className="relative flex shrink-0 justify-end @3xl:w-16">
          {/* Covers the end of the line, which runs up to the price however short it is. */}
          <span className="bg-card pl-1"><Price pick={pick} prices={prices} /></span>
        </span>
      )}
      <span
        className={cn(
          'flex min-w-0 flex-1 flex-col-reverse gap-x-2',
          isSet ? '@4xl:flex-row @4xl:items-center' : ['@3xl:items-center', left ? '@3xl:flex-row-reverse' : '@3xl:flex-row'],
        )}
      >
        <span className={cn('flex shrink-0', pick.pieces.main && '@3xl:w-18', isSet && '@4xl:w-37.5', left && '@3xl:justify-end')}>
          {pieces.map((piece) => (
            <ItemIcon
              key={piece.config}
              piece={piece}
              className={cn(isSet ? 'h-7 w-7.5' : 'h-7 w-8 @3xl:h-8 @3xl:w-9', missing.length > 0 && 'opacity-70 grayscale dark:brightness-150')}
            />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-ui leading-snug', !repeated && 'font-semibold')}>
            {index > 0 && (
              <span className="font-normal text-muted-foreground @3xl:sr-only">or </span>
            )}
            {/* A pair of items breaks between the two before it breaks inside a name. */}
            {pick.name.split(' + ').map((part, position) => (
              <Fragment key={part}>
                {position > 0 && ' + '}
                <span className="inline-block text-balance">{part}</span>
              </Fragment>
            ))}
          </span>
          {details.map((detail) => (
            <span key={String(detail)} className="block text-meta leading-snug text-muted-foreground">{detail}</span>
          ))}
          {missing.length > 0 && (
            <span className="block text-meta leading-snug text-destructive">Needs {missing.join(', ')}</span>
          )}
        </span>
      </span>
    </li>
  );
}

function Options({
  label,
  picks,
  previous = [],
  side,
  missingFor,
  prices,
}: {
  label: string;
  picks: readonly GearPick[];
  previous?: readonly GearPick[];
  side: Side;
  missingFor: (pick: GearPick) => string[];
  prices?: GearPricesState;
}) {
  if (picks.length === 0) return null;
  return (
    <ul
      aria-label={label}
      className={cn(
        'relative col-start-2 m-0 flex max-w-none list-none flex-col justify-center p-0',
        side === 'left' ? '@3xl:col-start-1 @3xl:row-start-1' : '@3xl:col-start-3 @3xl:row-start-1',
        // Sets the armour apart from the weapons above it.
        '@max-3xl:[ul+&]:mt-2.5',
      )}
    >
      {/* Joins the options to the spine. */}
      <span
        aria-hidden="true"
        className={cn(
          lineClassName,
          'top-1/2 hidden h-px @3xl:block',
          side === 'left' ? '-right-5 left-[calc(100%-0.875rem)]' : 'right-[calc(100%-0.875rem)] -left-5',
        )}
      />
      {picks.map((pick, index) => (
        <Option
          key={pick.name}
          pick={pick}
          index={index}
          count={picks.length}
          side={side}
          repeated={picks.length === 1 && previous.some(({ name }) => name === pick.name)}
          missing={missingFor(pick)}
          prices={prices}
        />
      ))}
    </ul>
  );
}

const tierClassName =
  'relative m-0 grid grid-cols-[2.5rem_minmax(0,1fr)] py-1 @3xl:grid-cols-[minmax(0,1fr)_2.5rem_minmax(0,1fr)] @3xl:py-0.5';

function TierLabel({ tier }: { tier: number }) {
  return (
    <span className="relative z-10 col-start-1 row-span-2 row-start-1 self-start justify-self-center bg-card px-1 py-1 text-ui leading-snug font-semibold tabular-nums @3xl:col-start-2 @3xl:row-span-1 @3xl:mt-0 @3xl:self-center">
      T{Math.floor(tier)}
    </span>
  );
}

/** What a swap takes off, and what has to be done before it. */
function Replaced({ pieces, waitsFor }: { pieces: readonly GearPiece[]; waitsFor: GearPiece['dependsOn'] }) {
  return (
    <div className="relative col-start-2 flex items-start gap-2 py-1 pl-2 @3xl:col-start-1 @3xl:row-start-1 @3xl:flex-row-reverse @3xl:items-center @3xl:pr-10 @3xl:pl-0 @3xl:text-right">
      <ArrowRight aria-hidden="true" className="absolute top-1/2 right-2 hidden size-4 -translate-y-1/2 text-muted-foreground @3xl:block" />
      <span className="flex shrink-0">
        {pieces.map((piece) => <ItemIcon key={piece.config} piece={piece} className="opacity-60" />)}
      </span>
      <span className="min-w-0 text-meta leading-snug text-muted-foreground">
        {pieces.map(({ name }) => <span key={name} className="block">Replaces {name}</span>)}
        {waitsFor && (
          <span className="block">
            <span className="font-semibold text-foreground">Only after {waitsFor.name}.</span> {waitsFor.reason}
          </span>
        )}
      </span>
    </div>
  );
}

function ModeChoice({
  style,
  mode,
  onChange,
}: {
  style: CombatStyle;
  mode: GearMode;
  onChange: (mode: GearMode) => void;
}) {
  return (
    <fieldset className="m-0 flex flex-wrap gap-x-5 gap-y-2 border-0 p-0">
      <legend className="sr-only">Gear for</legend>
      {(['pvm', 'training'] as const).map((option) => (
        <Label key={option} className="cursor-pointer text-ui font-normal">
          <input
            type="radio"
            name="gear-mode"
            className="m-0 size-4 cursor-pointer accent-primary"
            checked={mode === option}
            onChange={() => onChange(option)}
          />
          {gearModeLabels[style][option]}
        </Label>
      ))}
    </fieldset>
  );
}

function PriceSource({ checkedAt }: { checkedAt: Date }) {
  return (
    <p className="m-0 max-w-none border-t px-4 py-2.5 text-meta text-muted-foreground">
      Live Grand Exchange prices from the RuneScape Wiki, checked at{' '}
      {checkedAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
    </p>
  );
}

/** Upgrade route for a combat style. Without `style` it has a tab for each one. */
export function GearRecommendations({ style: fixedStyle }: { style?: CombatStyle }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { playerData, getSkillLevel } = usePlayerData();

  const style = fixedStyle ?? parseGearStyle(searchParams.get('style'));
  const data = gearByStyle[style];
  const mode: GearMode = searchParams.get('mode') === 'training' ? 'training' : 'pvm';
  const ironmanOnly = searchParams.get('ironman') === '1';

  const stages = useMemo(
    () => buildGearStages(style, data[mode], { ironmanOnly }),
    [style, data, mode, ironmanOnly],
  );
  const livePrices = useGearPrices(!ironmanOnly);
  const prices = ironmanOnly ? undefined : livePrices;

  const updateParams = (changes: Record<string, string | null>) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null) next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  // Stats only show what can't be worn yet. Nothing is missing until a player is loaded.
  const missingFor = (pick: GearPick) =>
    playerData ? unmetRequirements(pickRequirements(pick), getSkillLevel).map(formatRequirement) : [];

  // Swaps within a finished set follow the tiers, since each depends on the last.
  const tiers = stages.filter(({ armour }) => !armour[0]?.order);
  const swaps = stages.filter(({ armour }) => armour[0]?.order);
  const previousPicks = (index: number, track: GearTrack) =>
    tiers.slice(0, index).filter((stage) => stage[track].length > 0).at(-1)?.[track];
  const shared = { missingFor, prices: prices?.status === 'error' ? undefined : prices };
  const replacedBy = (stage: GearStage) => {
    const slots = new Set(stage.armour.flatMap(({ pieces }) => Object.keys(pieces) as GearSlot[]));
    return [...slots].flatMap((slot) => replacedPiece(stages, stage, slot) ?? []);
  };
  const waitsFor = ({ armour }: GearStage) =>
    armour.flatMap(({ pieces }) => Object.values(pieces)).find(({ dependsOn }) => dependsOn)?.dependsOn;

  const route = (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b px-4 py-3">
        {!gearCategoriesMatch(data.training, data.pvm) && (
          <ModeChoice style={style} mode={mode} onChange={(next) => updateParams({ mode: next === 'pvm' ? null : next })} />
        )}
        <Label className="cursor-pointer text-ui font-normal @lg:ml-auto">
          <Checkbox
            checked={ironmanOnly}
            onCheckedChange={(checked) => updateParams({ ironman: checked === true ? '1' : null })}
          />
          Ironman
        </Label>
      </div>
      {prices?.status === 'error' && (
        <p role="status" className="m-0 max-w-none border-b px-4 py-2.5 text-meta text-destructive">
          Grand Exchange prices couldn't be loaded
        </p>
      )}
      <div className="relative px-2 @3xl:px-4">
        {/* The spine every tier hangs off. */}
        <span aria-hidden="true" className={cn(lineClassName, 'inset-y-0 left-7 w-px @3xl:left-1/2')} />
        <div aria-hidden="true" className="hidden grid-cols-2 gap-x-26 pt-3 text-ui font-bold @3xl:grid">
          <span className="text-right">Weapons</span>
          <span>Armour</span>
        </div>
        <ol className="m-0 max-w-none list-none p-0 py-2">
          {tiers.map((stage, index) => (
            <li key={stage.tier} className={tierClassName}>
              <TierLabel tier={stage.tier} />
              <Options label="Weapons" side="left" picks={stage.weapons} previous={previousPicks(index, 'weapons')} {...shared} />
              <Options label="Armour" side="right" picks={stage.armour} previous={previousPicks(index, 'armour')} {...shared} />
            </li>
          ))}
        </ol>
        {swaps.length > 0 && (
          <section className="pb-2">
            <h3 className="relative m-0 w-fit bg-card px-2 font-sans text-ui font-bold @3xl:mx-auto">Endgame swaps</h3>
            <ol className="m-0 max-w-none list-none p-0">
              {swaps.map((stage) => (
                <li key={stage.tier} className={tierClassName}>
                  <TierLabel tier={stage.tier} />
                  <Replaced pieces={replacedBy(stage)} waitsFor={waitsFor(stage)} />
                  <Options label="Armour" side="right" picks={stage.armour} {...shared} />
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      {prices?.status === 'ready' && <PriceSource checkedAt={prices.checkedAt} />}
    </>
  );

  return (
    <div data-ui>
      <PlayerSearch />
      <Card className="@container mt-4">
        {fixedStyle ? route : (
          <Tabs
            value={style}
            onValueChange={(next) => updateParams({ style: next === 'necromancy' ? null : next })}
          >
            <TabsList aria-label="Combat style">
              {gearStyles.map(({ id, label }) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
            </TabsList>
            <TabsContent value={style}>{route}</TabsContent>
          </Tabs>
        )}
      </Card>
    </div>
  );
}
