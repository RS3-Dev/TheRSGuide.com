// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { PlayerDataContext, type PlayerDataContextValue } from '@/components/player/player-data-context'
import { SkillTrainingLookup } from './skill-training-lookup'

vi.mock('./skill-content', () => ({
  SkillContent: ({ skill }: { skill: string }) => <h2>{skill} training</h2>,
}))

function Navigation() {
  const location = useLocation()
  const navigate = useNavigate()
  return <>
    <output aria-label="URL query">{location.search}</output>
    <button onClick={() => navigate(-1)}>Back</button>
  </>
}

function renderLookup(query = '') {
  const value: PlayerDataContextValue = {
    playerData: null, loading: false, error: null, lastSearch: '',
    searchPlayer: vi.fn(), getSkillLevel: () => null, isQuestComplete: () => null,
  }
  render(<MemoryRouter initialEntries={[`/guides/skill-training${query}`]}>
    <PlayerDataContext.Provider value={value}>
      <SkillTrainingLookup />
      <Navigation />
    </PlayerDataContext.Provider>
  </MemoryRouter>)
}

describe('skill training selection', () => {
  it('keeps the selected skill visible when clicked again', async () => {
    const user = userEvent.setup()
    renderLookup()
    await user.click(screen.getByRole('button', { name: 'Attack' }))
    expect(screen.getByRole('button', { name: 'Attack' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'attack training' })).toBeVisible()
  })

  it('loads a shared selection, preserves other query parameters, and follows Back', async () => {
    const user = userEvent.setup()
    renderLookup('?skill=Hunter&username=Player')
    expect(screen.getByRole('heading', { name: 'hunter training' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Crafting' }))
    expect(screen.getByRole('heading', { name: 'crafting training' })).toBeVisible()
    const query = new URLSearchParams(screen.getByLabelText('URL query').textContent!)
    expect(query.get('skill')).toBe('crafting')
    expect(query.get('username')).toBe('Player')
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('heading', { name: 'hunter training' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Hunter' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('falls back to Attack for an invalid URL skill', () => {
    renderLookup('?skill=not-a-skill')
    expect(screen.getByRole('heading', { name: 'attack training' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Attack' })).toHaveAttribute('aria-pressed', 'true')
  })
})
