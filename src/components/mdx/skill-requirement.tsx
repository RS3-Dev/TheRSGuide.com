import { usePlayerData } from '@/components/player/player-data-context'
import { canonicalSkillName } from '@/lib/player-profile'

interface SkillRequirementProps {
  skill: string
  level: number
}

export function SkillRequirement({ skill, level }: SkillRequirementProps) {
  const { playerData, getSkillLevel } = usePlayerData()
  const name = canonicalSkillName(skill) ?? skill
  const playerLevel = playerData ? getSkillLevel(name) : null
  const met = playerLevel === null ? null : playerLevel >= level

  return (
    <span
      className={`inline-flex items-baseline gap-1 whitespace-nowrap ${
        met === null ? '' : met ? 'text-success' : 'text-destructive'
      }`}
    >
      <span>{level} {name}</span>
      {met !== null && (
        <>
          <svg aria-hidden="true" className="inline size-3 self-center" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={met ? 'M5 13l4 4L19 7' : 'M6 18L18 6M6 6l12 12'} />
          </svg>
          <span className="sr-only">{met ? ' (requirement met)' : ` (requires level ${level}; current level ${playerLevel})`}</span>
        </>
      )}
    </span>
  )
}
