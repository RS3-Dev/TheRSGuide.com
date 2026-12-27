import type { PlayerDataContextValue } from '@/components/player/player-data-context'
import {
  RUNESCAPE_SKILLS,
  playerQuestCompleted,
  playerSkillLevel,
  type PlayerProfile,
} from '@/lib/player-profile'

const levels: Record<string, number> = {
  Agility: 75, Construction: 68, Crafting: 80, Dungeoneering: 60, Firemaking: 62,
  Herblore: 78, Hunter: 24, Magic: 82, Mining: 77, Prayer: 71, Ranged: 80,
  Slayer: 70, Summoning: 75, Thieving: 53, Woodcutting: 79,
}

const samplePlayer: PlayerProfile = {
  username: 'Sample player',
  totalLevel: 1800,
  skills: RUNESCAPE_SKILLS.map((name) => ({ name, level: levels[name] ?? 50, xp: 0, rank: 0 })),
  quests: ['Priest in Peril', 'The Dig Site', 'Druidic Ritual', 'Making History', 'Biohazard', 'Plague City']
    .map((title) => ({ title, status: 'Completed' })),
}

/** Stand-in player data, so the gallery can show both states without a lookup. */
export function samplePlayerContext(loaded: boolean): PlayerDataContextValue {
  const playerData = loaded ? samplePlayer : null
  return {
    playerData,
    loading: false,
    error: null,
    lastSearch: loaded ? samplePlayer.username : '',
    searchPlayer: async () => {},
    getSkillLevel: (skill) => playerSkillLevel(playerData, skill),
    isQuestComplete: (quest) => playerQuestCompleted(playerData, quest),
  }
}
