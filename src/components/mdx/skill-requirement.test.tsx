// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PlayerDataContext, type PlayerDataContextValue } from '@/components/player/player-data-context'
import { playerSkillLevel, type PlayerProfile } from '@/lib/player-profile'
import { SkillRequirement } from './skill-requirement'
import { SkillContent } from './skill-content'

function context(level: number | null, loaded = true): PlayerDataContextValue {
  const playerData: PlayerProfile | null = loaded ? {
    username: 'Player', totalLevel: level ?? 0, quests: null,
    skills: level === null ? [] : [{ name: 'Crafting', level, xp: 0, rank: 0 }],
  } : null
  return {
    playerData, loading: false, error: null, lastSearch: '', searchPlayer: vi.fn(),
    getSkillLevel: (skill) => playerSkillLevel(playerData, skill), isQuestComplete: () => null,
  }
}

describe('inline skill requirements', () => {
  it('updates from below the requirement to met at the exact level', () => {
    const view = (level: number) => <PlayerDataContext.Provider value={context(level)}>
      <p>Also requires <SkillRequirement skill="crafting" level={10} />.</p>
    </PlayerDataContext.Provider>
    const { rerender } = render(view(9))
    expect(screen.getByText('10 Crafting')).toBeVisible()
    expect(screen.getByText(/current level 9/)).toBeInTheDocument()
    expect(screen.queryByText('(requirement met)')).not.toBeInTheDocument()
    rerender(view(10))
    expect(screen.getByText('(requirement met)')).toBeInTheDocument()
    expect(screen.queryByText(/current level 9/)).not.toBeInTheDocument()
  })

  it.each([true, false])('keeps an unavailable skill neutral (profile loaded=%s)', (loaded) => {
    render(<PlayerDataContext.Provider value={context(null, loaded)}>
      <SkillRequirement skill="Crafting" level={10} />
    </PlayerDataContext.Provider>)
    expect(screen.getByText('10 Crafting')).toBeVisible()
    expect(screen.queryByText(/requirement met|current level/)).not.toBeInTheDocument()
  })

  it('renders birdhouse Crafting requirements inside the description using player levels', () => {
    render(<PlayerDataContext.Provider value={context(10)}>
      <SkillContent skill="hunter" />
    </PlayerDataContext.Provider>)
    const oak = screen.getByText('Oak birdhouse runs on Havenhythe.', { exact: false })
    expect(oak.tagName).toBe('P')
    expect(oak).toHaveTextContent('also requires 10 Crafting')
    expect(oak).toHaveTextContent('requirement met')
    const willow = screen.getByText('Willow birdhouse runs on Havenhythe.', { exact: false })
    expect(willow).toHaveTextContent('also requires 20 Crafting')
    expect(willow).toHaveTextContent('current level 10')
  })
})
