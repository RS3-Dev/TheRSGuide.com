import gearData from '@/data/gear-by-style.json'
import gearPieces from '@/data/gear-pieces.json'

export type CombatStyle = 'necromancy' | 'magic' | 'melee' | 'ranged'
export type GearMode = 'training' | 'pvm'
export type GearTrack = 'weapons' | 'armour'
export type GearSlot =
  | 'head'
  | 'cape'
  | 'neck'
  | 'ammo'
  | 'main'
  | 'body'
  | 'offhand'
  | 'legs'
  | 'hands'
  | 'feet'
  | 'ring'

export type GearPiece = {
  name: string
  config: string
  // Its Grand Exchange item. Left out when it can't be traded.
  itemId?: number
  requires?: Record<string, number>
  // Another item that has to come first, named as it is on that item's piece.
  dependsOn?: { name: string; reason: string }
}
export type GearPieces = Partial<Record<GearSlot, GearPiece>>
export type GearRequirement = { skill: string; level: number }

export type GearItem = {
  name: string
  tier: number
  // Separates upgrades within a tier that have to happen one after another.
  order?: number
  ironman?: boolean
  note?: string
}

export type GearCategory = Record<GearTrack, GearItem[]>

export type GearPick = GearItem & {
  pieces: GearPieces
  exampleSet?: string
}

export type GearStage = { tier: number } & Record<GearTrack, GearPick[]>

const GEAR_IMAGE_BASE = 'https://cdn.featfinder.net/BankTags'

const piecesByTrack = gearPieces as unknown as Record<
  GearTrack,
  Record<string, GearPieces>
>
const exampleSets: Record<string, string> = gearPieces.exampleSets

export const gearByStyle = gearData as Record<
  CombatStyle,
  Record<GearMode, GearCategory>
>

export const gearStyles: readonly { id: CombatStyle; label: string }[] = [
  { id: 'necromancy', label: 'Necromancy' },
  { id: 'magic', label: 'Magic' },
  { id: 'melee', label: 'Melee' },
  { id: 'ranged', label: 'Ranged' },
]

export const DEFAULT_GEAR_STYLE: CombatStyle = 'necromancy'

export const parseGearStyle = (value: string | null): CombatStyle =>
  gearStyles.find(({ id }) => id === value)?.id ?? DEFAULT_GEAR_STYLE

export const gearModeLabels: Record<CombatStyle, Record<GearMode, string>> = {
  melee: { training: 'Training (Halberds)', pvm: 'PvM (Single Target)' },
  ranged: { training: 'Training (Chinchompas)', pvm: 'PvM (Single Target)' },
  magic: { training: 'Training', pvm: 'PvM' },
  necromancy: { training: 'Training', pvm: 'PvM' },
}

export const gearImageUrl = (config: string) => `${GEAR_IMAGE_BASE}/${config}.png`

// Some picks use a different item per style or per tier, keyed as `name@style` or `name@T90`.
export function resolveGearPieces(
  style: CombatStyle,
  track: GearTrack,
  item: Pick<GearItem, 'name' | 'tier'>
): GearPieces | undefined {
  const pieces = piecesByTrack[track]
  return (
    pieces[`${item.name}@${style}`] ??
    pieces[`${item.name}@T${item.tier}`] ??
    pieces[item.name]
  )
}

export function buildGearStages(
  style: CombatStyle,
  category: GearCategory,
  { ironmanOnly = false }: { ironmanOnly?: boolean } = {}
): GearStage[] {
  const stages = new Map<number, GearStage>()

  for (const track of ['weapons', 'armour'] as const) {
    for (const item of category[track]) {
      if (ironmanOnly && !item.ironman) continue
      const stageTier = item.tier + (item.order ?? 0) / 10
      let stage = stages.get(stageTier)
      if (!stage) {
        stage = { tier: stageTier, weapons: [], armour: [] }
        stages.set(stageTier, stage)
      }
      stage[track].push({
        ...item,
        pieces: resolveGearPieces(style, track, item) ?? {},
        exampleSet: exampleSets[item.name],
      })
    }
  }

  return [...stages.values()].sort((a, b) => a.tier - b.tier)
}

// The item a swap takes the place of, following the first option of each earlier upgrade.
export function replacedPiece(stages: readonly GearStage[], stage: GearStage, slot: GearSlot) {
  return stages
    .slice(0, stages.indexOf(stage))
    .flatMap(({ armour }) => armour[0]?.pieces[slot] ?? [])
    .at(-1)
}

// Chinchompas are used up as you fight, so the price of one says nothing about the upgrade.
export const isPriced = ({ name }: Pick<GearPiece, 'name'>) => !/chinchompa/i.test(name)

export const gearItemIds: readonly number[] = [...new Set(
  [...Object.values(piecesByTrack.weapons), ...Object.values(piecesByTrack.armour)]
    .flatMap((pieces) => Object.values(pieces))
    .filter(isPriced)
    .flatMap(({ itemId }) => itemId ?? [])
)]

// Rarely traded gear can have one wild trade, such as 3m for gloves worth 8k. The last buy and
// sell are both real prices, so use the one closer to the guide price.
export function livePrice(trade: { high: number | null; low: number | null } | undefined, guide?: number) {
  const { high, low } = trade ?? { high: null, low: null }
  if (high === null || low === null) return high ?? low ?? guide
  if (guide === undefined) return high
  const distance = (price: number) => Math.abs(Math.log(price / guide))
  return distance(low) < distance(high) ? low : high
}

// What a pick costs, or null when a piece isn't sold on the Grand Exchange.
export function pickPrice({ pieces }: Pick<GearPick, 'pieces'>, prices: ReadonlyMap<number, number>) {
  let total = 0
  for (const { itemId } of Object.values(pieces).filter(isPriced)) {
    const price = itemId === undefined ? undefined : prices.get(itemId)
    if (price === undefined) return null
    total += price
  }
  return total > 0 ? total : null
}

export function formatPrice(price: number) {
  if (price >= 1e9) return `${(price / 1e9).toFixed(2)}b`
  if (price >= 1e8) return `${Math.round(price / 1e6)}m`
  if (price >= 1e6) return `${Number((price / 1e6).toFixed(1))}m`
  if (price >= 1e3) return `${Math.round(price / 1e3)}k`
  return String(price)
}

export const pieceRequirements = (piece: GearPiece): GearRequirement[] =>
  Object.entries(piece.requires ?? {}).map(([skill, level]) => ({ skill, level }))

// A pick's pieces can differ, such as a chinchompa with a higher-level off-hand.
export function pickRequirements(pick: Pick<GearPick, 'pieces'>): GearRequirement[] {
  const levels = new Map<string, number>()
  for (const piece of Object.values(pick.pieces)) {
    for (const { skill, level } of pieceRequirements(piece)) {
      levels.set(skill, Math.max(levels.get(skill) ?? 0, level))
    }
  }
  return [...levels].map(([skill, level]) => ({ skill, level }))
}

export const formatRequirement = ({ skill, level }: GearRequirement) =>
  `${level} ${skill.charAt(0).toUpperCase()}${skill.slice(1)}`

// An unknown level is not unmet: hiscores can leave a skill's level unavailable.
export function unmetRequirements(
  requirements: readonly GearRequirement[],
  levelOf: (skill: string) => number | null
) {
  return requirements.filter(({ skill, level }) => {
    const current = levelOf(skill)
    return current !== null && current < level
  })
}

export function gearCategoriesMatch(a: GearCategory, b: GearCategory) {
  return (['weapons', 'armour'] as const).every(
    (track) =>
      a[track].length === b[track].length &&
      a[track].every(
        (item, index) =>
          item.name === b[track][index].name &&
          item.tier === b[track][index].tier
      )
  )
}
