import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { PICKS_STORAGE_KEY } from '@/lib/picks-state'
import {
  calculateSkillResults,
  type Relic,
} from '@/lib/skill-coverage'
import {
  SkillingSolver,
} from '@/components/mdx/skilling-solver'
import { TooltipProvider } from '@/components/ui/tooltip'

vi.mock('@/lib/privacy-preferences', () => ({ functionalStorageAllowed: vi.fn(() => true) }))

describe('SkillingSolver', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uses the best grade across relics and regions, solving only A or S', () => {
    const relic = (name: string, skillSolves: Relic['skillSolves']): Relic => ({
      name, skillSolves, image: '', tagline: '', tier: 1,
    })
    const results = calculateSkillResults([
      relic('First', [{ skill: 'agility', grade: 'B' }, { skill: 'mining', grade: 'B' }]),
      relic('Second', [{ skill: 'agility', grade: 'S' }]),
    ], [
      { id: 'one', name: 'Region One', grades: { agility: 'A', fishing: 'B', cooking: 'A' } },
      { id: 'two', name: 'Region Two', grades: { fishing: 'A', cooking: 'C' } },
    ])
    expect(results.get('agility')).toEqual({ grade: 'S', isSolved: true, sourceName: 'Second' })
    expect(results.get('fishing')).toEqual({ grade: 'A', isSolved: true, sourceName: 'Region Two' })
    expect(results.get('cooking')).toEqual({ grade: 'A', isSolved: true, sourceName: 'Region One' })
    expect(results.get('mining')).toEqual({ grade: 'B', isSolved: false, sourceName: 'First' })
    expect(results.get('attack')).toEqual({ grade: null, isSolved: false, sourceName: null })
  })

  it('loads region and relic choices saved by the picker', () => {
    const storedState = JSON.stringify({
      buildName: 'Shared route',
      isSpeculativeRelics: true,
      selectedBlessings: { 1: 'a' },
      selectedRegionIds: [
        'misthalin-havenhythe',
        'karamja',
        'asgarnia',
      ],
      selectedRelics: { 1: '1b' },
    })
    vi.stubGlobal('window', {
      location: { href: 'http://localhost/leagues/skilling-solves' },
      localStorage: {
        getItem: (key: string) =>
          key === PICKS_STORAGE_KEY ? storedState : null,
      },
    })

    const markup = renderToStaticMarkup(
      <TooltipProvider>
        <SkillingSolver />
      </TooltipProvider>,
    )

    expect(markup).toContain('Asgarnia')
    expect(markup).toContain('Clue Connoisseur')
    expect(markup).toContain('Infernal Fire')
    expect(markup).toMatch(/aria-label="Tier 1, option B, Golden Touch:[^"]+" aria-pressed="true"/)
  })

  it('includes the Rejuvenated bonus relic in skill coverage', () => {
    const storedState = JSON.stringify({
      buildName: 'Rejuvenated route',
      isSpeculativeRelics: true,
      selectedBlessings: {},
      selectedRejuvenatedRelic: '2c',
      selectedRegionIds: ['misthalin-havenhythe', 'karamja'],
      selectedRelics: { 6: '6a' },
    })
    vi.stubGlobal('window', {
      location: { href: 'http://localhost/leagues/skilling-solves' },
      localStorage: {
        getItem: (key: string) =>
          key === PICKS_STORAGE_KEY ? storedState : null,
      },
    })

    const markup = renderToStaticMarkup(
      <TooltipProvider>
        <SkillingSolver />
      </TooltipProvider>,
    )

    expect(markup).toMatch(/aria-label="Tier 2, option C, Divine Druid, paired with Rejuvenated:[^"]+" aria-pressed="true"/)
  })
})
