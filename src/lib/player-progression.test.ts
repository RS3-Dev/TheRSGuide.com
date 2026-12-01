import { describe, expect, it } from 'vitest'
import { evaluateRecommendation, progressionRecommendations } from './player-progression'
import type { PlayerProfile } from './player-profile'

const player = (agility: number, completedQuest?: string): PlayerProfile => ({
  username: 'Player', totalLevel: agility,
  skills: [{ name: 'Agility', level: agility, xp: 0, rank: 0 }],
  quests: completedQuest ? [{ title: completedQuest, status: 'Completed' }] : [],
})

describe('early-game unlock tracking', () => {
  it('unlocks Dive at 30 Agility without Succession', () => {
    const dive = progressionRecommendations.find((item) => item.title === 'Dive')!
    expect(evaluateRecommendation(dive, player(29)).status).toBe('locked')
    expect(evaluateRecommendation(dive, player(29)).missing).toEqual(['30 Agility'])
    expect(evaluateRecommendation(dive, player(30)).status).toBe('completed')
  })

  it('marks Devotion complete from One Piercing Note without an old drop unlock', () => {
    const devotion = progressionRecommendations.find((item) => item.title === 'Devotion Ability')!
    const result = evaluateRecommendation(devotion, player(1, 'One Piercing Note'))
    expect(result.status).toBe('completed')
    expect(result.manualChecks).toEqual([])
  })
})
