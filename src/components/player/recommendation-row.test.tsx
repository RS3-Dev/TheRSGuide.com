import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import { RecommendationRow } from './recommendation-row'
import { evaluateRecommendation, progressionRecommendations } from '@/lib/player-progression'

it('shows skill-unlocked Dive as confirmed by RuneScape without a manual checkbox', () => {
  const dive = progressionRecommendations.find((item) => item.title === 'Dive')!
  const recommendation = evaluateRecommendation(dive, {
    username: 'Player', totalLevel: 30,
    skills: [{ name: 'Agility', level: 30, xp: 0, rank: 0 }], quests: [],
  })
  const markup = renderToStaticMarkup(
    <MemoryRouter><RecommendationRow recommendation={recommendation} onManualCompletionChange={() => {}} /></MemoryRouter>,
  )
  expect(markup).toContain('Confirmed by RuneScape')
  expect(markup).not.toContain('Mark Dive')
})
