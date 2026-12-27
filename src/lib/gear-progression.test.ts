import { describe, expect, it } from 'vitest'

import gearPieces from '@/data/gear-pieces.json'
import {
  buildGearStages,
  formatPrice,
  formatRequirement,
  gearByStyle,
  gearCategoriesMatch,
  gearImageUrl,
  gearStyles,
  livePrice,
  pickPrice,
  pickRequirements,
  replacedPiece,
  resolveGearPieces,
  unmetRequirements,
  type GearPieces,
} from './gear-progression'

const allItems = gearStyles.flatMap(({ id: style }) =>
  (['training', 'pvm'] as const).flatMap((mode) =>
    (['weapons', 'armour'] as const).flatMap((track) =>
      gearByStyle[style][mode][track].map((item) => ({ style, mode, track, item }))
    )
  )
)

describe('gear piece mapping', () => {
  it('maps every recommendation to at least one item', () => {
    for (const { style, track, item } of allItems) {
      const pieces = resolveGearPieces(style, track, item)
      expect(pieces, `${style} ${track} ${item.name} T${item.tier}`).toBeDefined()
      expect(Object.keys(pieces ?? {}).length).toBeGreaterThan(0)
    }
  })

  it('keeps weapons in hand slots and armour in worn slots', () => {
    for (const { style, track, item } of allItems) {
      const slots = Object.keys(resolveGearPieces(style, track, item) ?? {})
      const allowed = track === 'weapons' ? ['main', 'offhand'] : ['head', 'body', 'legs', 'hands', 'feet']
      expect(slots.filter((slot) => !allowed.includes(slot)), item.name).toEqual([])
    }
  })

  it('has no mapping entries that the guide does not use', () => {
    const used = new Set(allItems.map(({ style, track, item }) =>
      resolveGearPieces(style, track, item)
    ))
    for (const track of ['weapons', 'armour'] as const) {
      for (const [key, pieces] of Object.entries(gearPieces[track] as Record<string, GearPieces>)) {
        expect(used.has(pieces), key).toBe(true)
      }
    }
  })

  it('uses a distinct item for each tier of tiered necromancy gear', () => {
    const configFor = (tier: number) =>
      resolveGearPieces('necromancy', 'weapons', { name: 'Death Guard + Skull Lantern', tier })?.main?.config
    expect(configFor(20)).toBe('NECRO_UNDERWORLD_ARMGUARD_T20')
    expect(configFor(90)).toBe('NECRO_UNDERWORLD_ARMGUARD_T90')
  })

  it('uses the style variant of hybrid weapons', () => {
    const item = { name: 'Sunspear', tier: 78 }
    expect(resolveGearPieces('melee', 'weapons', item)?.main?.config).toBe('MYQ7_SUNSPEAR_MELEE')
    expect(resolveGearPieces('magic', 'weapons', item)?.main?.config).toBe('MYQ7_SUNSPEAR_MAGIC')
  })

  it('leaves slots empty when a set has no piece for them', () => {
    const sirenic = resolveGearPieces('ranged', 'armour', { name: 'Sirenic Armour', tier: 90 })
    expect(Object.keys(sirenic ?? {}).sort()).toEqual(['body', 'head', 'legs'])
  })

  it('builds CDN URLs from config names', () => {
    expect(gearImageUrl('RUNE_PLATEBODY')).toBe('https://cdn.featfinder.net/BankTags/RUNE_PLATEBODY.png')
  })
})

describe('gear requirements', () => {
  const requirementsFor = (style: typeof gearStyles[number]['id'], track: 'weapons' | 'armour', name: string, tier: number) =>
    pickRequirements({ pieces: resolveGearPieces(style, track, { name, tier }) ?? {} })

  it('only starter gear and the Deathtouch Bracelet have no level requirement', () => {
    for (const { style, track, item } of allItems) {
      if (item.tier > 1 && item.name !== 'Deathtouch Bracelet') {
        expect(requirementsFor(style, track, item.name, item.tier), `${style} ${item.name}`).not.toEqual([])
      }
    }
  })

  it('uses real skills', () => {
    const skills = new Set(['attack', 'strength', 'defence', 'constitution', 'ranged', 'magic', 'necromancy', 'agility'])
    for (const { style, track, item } of allItems) {
      for (const { skill } of requirementsFor(style, track, item.name, item.tier)) {
        expect(skills.has(skill), `${item.name}: ${skill}`).toBe(true)
      }
    }
  })

  it('reads the requirement that differs from the usual pattern', () => {
    expect(requirementsFor('melee', 'weapons', 'Ek-Zekkil', 95)).toEqual([{ skill: 'strength', level: 95 }])
    expect(requirementsFor('magic', 'armour', 'Lunar Armour', 60)).toEqual([
      { skill: 'defence', level: 40 },
      { skill: 'magic', level: 60 },
    ])
    expect(requirementsFor('melee', 'armour', 'Torva Armour', 80)).toEqual([
      { skill: 'defence', level: 80 },
      { skill: 'constitution', level: 80 },
    ])
  })

  it('follows the tier of tiered necromancy gear', () => {
    expect(requirementsFor('necromancy', 'weapons', 'Death Guard + Skull Lantern', 1)).toEqual([])
    expect(requirementsFor('necromancy', 'weapons', 'Death Guard + Skull Lantern', 70)).toEqual([{ skill: 'necromancy', level: 70 }])
    expect(requirementsFor('necromancy', 'armour', 'Deathwarden Armour', 70)).toEqual([{ skill: 'defence', level: 70 }])
    expect(requirementsFor('necromancy', 'armour', 'Deathdealer Armour', 70)).toEqual([
      { skill: 'defence', level: 70 },
      { skill: 'necromancy', level: 70 },
    ])
  })

  it('takes the highest level across the pieces of a pick', () => {
    expect(requirementsFor('ranged', 'weapons', 'Mechanized Chinchompas + Offhand Blightbound Crossbow', 92)).toEqual([
      { skill: 'ranged', level: 92 },
    ])
  })

  it('reports only the requirements above the given levels', () => {
    const requirements = [{ skill: 'defence', level: 80 }, { skill: 'constitution', level: 80 }]
    const levels: Record<string, number> = { defence: 80, constitution: 79 }
    expect(unmetRequirements(requirements, (skill) => levels[skill])).toEqual([{ skill: 'constitution', level: 80 }])
    expect(unmetRequirements(requirements, () => null)).toEqual([])
    expect(formatRequirement(requirements[1])).toBe('80 Constitution')
  })
})

describe('buildGearStages', () => {
  const stages = buildGearStages('melee', gearByStyle.melee.pvm)

  it('keeps every recommendation, in ascending tier order', () => {
    const { weapons, armour } = gearByStyle.melee.pvm
    expect(stages.flatMap((stage) => stage.weapons)).toHaveLength(weapons.length)
    expect(stages.flatMap((stage) => stage.armour)).toHaveLength(armour.length)
    const tiers = stages.map((stage) => stage.tier)
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b))
    expect(new Set(tiers).size).toBe(tiers.length)
  })

  it('groups same-tier picks as alternatives and preserves notes and flags', () => {
    const tier90 = stages.find((stage) => stage.tier === 90)
    expect(tier90?.weapons.map((pick) => pick.name)).toEqual([
      'Ruinous Rapier + Off-hand Ruinous Rapier',
      'Drygore Longswords',
    ])
    expect(tier90?.armour.map((pick) => pick.name)).toEqual([
      'Masterwork Melee Armour',
      'Malevolent Armour',
    ])
    const first = stages[0].weapons[0]
    expect(first).toMatchObject({ note: 'From Blood Pact Quest', ironman: true })
  })

  it('does not carry picks into tiers that do not list them', () => {
    const tier40 = stages.find((stage) => stage.tier === 40)
    expect(tier40?.weapons.map((pick) => pick.name)).toEqual(['Adamant Swords'])
    expect(tier40?.armour).toEqual([])
  })

  it('filters to ironman-friendly picks and keeps a path for every style', () => {
    for (const { id } of gearStyles) {
      for (const mode of ['training', 'pvm'] as const) {
        const filtered = buildGearStages(id, gearByStyle[id][mode], { ironmanOnly: true })
        expect(filtered.length).toBeGreaterThan(0)
        expect(
          filtered.flatMap((stage) => [...stage.weapons, ...stage.armour]).every((pick) => pick.ironman)
        ).toBe(true)
      }
    }
  })

  it('marks Barrows as an example set', () => {
    const tier70 = stages.find((stage) => stage.tier === 70)
    expect(tier70?.armour.find((pick) => pick.name === 'Barrows Armour')?.exampleSet).toBe("Dharok's")
  })
})

describe('replacedPiece', () => {
  it('finds the item a swap takes the place of', () => {
    const stages = buildGearStages('necromancy', gearByStyle.necromancy.pvm)
    expect(replacedPiece(stages, stages.at(-1)!, 'hands')?.name).toBe('Hand wrap of the First Necromancer')
    expect(replacedPiece(stages, stages.at(-2)!, 'head')?.name).toBe('Crown of the First Necromancer')
  })
})

describe('prices', () => {
  const piece = (name: string, itemId?: number) => ({ name, config: 'ITEM', itemId })

  it('gives each tier of necromancy gear its own item', () => {
    const idFor = (tier: number) =>
      resolveGearPieces('necromancy', 'weapons', { name: 'Death Guard + Skull Lantern', tier })?.main?.itemId
    expect([20, 40, 60, 70, 80, 90].map(idFor)).toEqual([55504, 55512, 55520, 55524, 55532, 55540])
  })

  it('uses the last buy or sell, whichever is closer to the guide price', () => {
    expect(livePrice({ high: 3_000_000, low: 9_000 }, 8_000)).toBe(9_000)
    expect(livePrice({ high: 14_000_000, low: 2_000_000 }, 13_900_000)).toBe(14_000_000)
  })

  it('makes do with the prices there are', () => {
    expect(livePrice({ high: 12, low: 10 })).toBe(12)
    expect(livePrice({ high: null, low: 10 }, 50)).toBe(10)
    expect(livePrice(undefined, 50)).toBe(50)
    expect(livePrice(undefined)).toBeUndefined()
  })

  it('adds up a set, and has no price when a piece is not sold', () => {
    const prices = new Map([[1, 5], [2, 10]])
    expect(pickPrice({ pieces: { head: piece('Helm', 1), body: piece('Body', 2) } }, prices)).toBe(15)
    expect(pickPrice({ pieces: { head: piece('Helm', 1), body: piece('Body', 3) } }, prices)).toBeNull()
    expect(pickPrice({ pieces: { head: piece('Helm', 1), body: piece('Body') } }, prices)).toBeNull()
  })

  it('leaves out chinchompas', () => {
    const pieces = { main: piece('Red chinchompa', 1), offhand: piece('Off-hand rune crossbow', 2) }
    expect(pickPrice({ pieces }, new Map([[1, 500], [2, 5000]]))).toBe(5000)
  })

  it('shortens prices the way the game does', () => {
    expect([950, 54_321, 2_800_000, 81_794_494, 128_389_602, 2_149_215_917].map(formatPrice)).toEqual([
      '950', '54k', '2.8m', '81.8m', '128m', '2.15b',
    ])
  })
})

describe('item dependencies', () => {
  it('always lists a dependency in an earlier upgrade of the same path', () => {
    let checked = 0
    for (const { id } of gearStyles) {
      for (const mode of ['training', 'pvm'] as const) {
        for (const ironmanOnly of [false, true]) {
          const stages = buildGearStages(id, gearByStyle[id][mode], { ironmanOnly })
          const piecesAt = (stage: typeof stages[number]) =>
            [...stage.weapons, ...stage.armour].flatMap((pick) => Object.values(pick.pieces))
          stages.forEach((stage, index) => {
            for (const piece of piecesAt(stage)) {
              if (!piece.dependsOn) continue
              checked += 1
              const earlier = stages.slice(0, index).flatMap(piecesAt).map(({ name }) => name)
              expect(earlier, `${id} ${mode} ${piece.name}`).toContain(piece.dependsOn.name)
            }
          })
        }
      }
    }
    expect(checked).toBeGreaterThan(0)
  })

  it('orders upgrades within a tier without touching other tiers', () => {
    const stages = buildGearStages('necromancy', gearByStyle.necromancy.pvm)
    expect(stages.map(({ tier }) => tier).slice(-3)).toEqual([95, 95.1, 95.2])
    expect(stages.at(-1)?.armour.map(({ name }) => name)).toEqual(['Cinderbane Gloves', 'Deathtouch Bracelet'])
    expect(stages.at(-2)?.armour.map(({ name }) => name)).toEqual(['Visage of the First Necromancer'])
    expect(stages.at(-3)?.weapons.map(({ name }) => name)).toEqual(['Omni Guard + Soulbound Lantern'])
  })
})

describe('gearCategoriesMatch', () => {
  it('detects styles whose training and PvM paths match', () => {
    expect(gearCategoriesMatch(gearByStyle.magic.training, gearByStyle.magic.pvm)).toBe(true)
    expect(gearCategoriesMatch(gearByStyle.melee.training, gearByStyle.melee.pvm)).toBe(false)
  })
})
