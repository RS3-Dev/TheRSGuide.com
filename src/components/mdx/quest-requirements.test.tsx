// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import { PlayerDataContext, type PlayerDataContextValue } from '@/components/player/player-data-context'
import { QuestRequirements } from './quest-requirements'

vi.mock('./skill-drawer', () => ({ SkillDrawer: () => null }))

function panel(completed: boolean | null, loaded = true) {
  const value: PlayerDataContextValue = {
    playerData: loaded ? { username: 'Player', totalLevel: 0, skills: [], quests: null } : null,
    loading: false, error: null, lastSearch: '', searchPlayer: vi.fn(),
    getSkillLevel: () => null,
    isQuestComplete: (name) => name === 'Desert Treasure' ? completed : true,
  }
  return <MemoryRouter><PlayerDataContext.Provider value={value}>
    <QuestRequirements questName="Desert Treasure" />
  </PlayerDataContext.Provider></MemoryRouter>
}

describe('quest guide completion', () => {
  it('shows completion of the guide quest and updates when the profile changes', () => {
    const { rerender } = render(panel(true))
    expect(screen.getByRole('link', { name: 'Desert Treasure quest guide, Completed' }))
      .toHaveAttribute('href', 'https://runescape.wiki/w/Desert_Treasure/Quick_guide')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    rerender(panel(false))
    expect(screen.queryByRole('link', { name: /quest guide, Completed/ })).not.toBeInTheDocument()
  })

  it.each([[false, true], [null, true], [true, false]] as const)(
    'does not infer completion from prerequisites (completed=%s, loaded=%s)',
    (completed, loaded) => {
      render(panel(completed, loaded))
      expect(screen.queryByRole('link', { name: /quest guide, Completed/ })).not.toBeInTheDocument()
    },
  )
})
