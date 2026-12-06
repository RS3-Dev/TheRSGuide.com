// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { PlayerDataContext, type PlayerDataContextValue } from '@/components/player/player-data-context'
import { QuestRequirements } from './quest-requirements'

vi.mock('./skill-drawer', () => ({ SkillDrawer: () => null }))
vi.mock('@/data/quests.json', () => ({
  default: { Quests: [
    { name: 'Root', requirements: { quest: ['Middle'], skill: [] } },
    { name: 'Middle', requirements: { quest: ['Branch'], skill: [] } },
    { name: 'Branch', requirements: { quest: ['Leaf'], skill: [] } },
    { name: 'Leaf', requirements: { quest: [], skill: [] } },
  ] },
}))

function renderPanel() {
  const value: PlayerDataContextValue = {
    playerData: null, loading: false, error: null, lastSearch: '',
    searchPlayer: vi.fn(), getSkillLevel: () => null, isQuestComplete: () => null,
  }
  render(<MemoryRouter><PlayerDataContext.Provider value={value}>
    <QuestRequirements quests={['Root']} />
  </PlayerDataContext.Provider></MemoryRouter>)
}

describe('quest tree disclosure controls', () => {
  it('expands and collapses a branch from a separate keyboard-accessible control', async () => {
    const user = userEvent.setup()
    renderPanel()
    const toggle = screen.getByRole('button', { name: 'Show Branch requirements' })
    const guide = screen.getByRole('link', { name: 'Branch' })
    expect(guide).toHaveAttribute('href', 'https://runescape.wiki/w/Branch/Quick_guide')
    expect(guide).toHaveAttribute('target', '_blank')
    expect(guide).not.toContainElement(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: 'Leaf' })).not.toBeInTheDocument()
    toggle.focus()
    await user.keyboard('{Enter}')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById(toggle.getAttribute('aria-controls')!))
      .toContainElement(screen.getByRole('link', { name: 'Leaf' }))
    await user.keyboard(' ')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: 'Leaf' })).not.toBeInTheDocument()
  })

  it('keeps expand all and collapse working with the inline controls', async () => {
    const user = userEvent.setup()
    renderPanel()
    await user.click(screen.getByRole('button', { name: /Expand all/ }))
    expect(screen.getByRole('link', { name: 'Leaf' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Hide Branch requirements' }))
      .toHaveAttribute('aria-expanded', 'true')
    await user.click(screen.getByRole('button', { name: 'Collapse' }))
    expect(screen.queryByRole('link', { name: 'Leaf' })).not.toBeInTheDocument()
  })
})
