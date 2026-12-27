import { Check, X } from 'lucide-react'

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
          {met
            ? <Check aria-hidden="true" className="size-3.5 self-center" strokeWidth={2.5} />
            : <X aria-hidden="true" className="size-3.5 self-center" strokeWidth={2.5} />}
          <span className="sr-only">{met ? ' (requirement met)' : ` (requires level ${level}; current level ${playerLevel})`}</span>
        </>
      )}
    </span>
  )
}
