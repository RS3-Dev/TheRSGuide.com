'use client'

import { useMemo } from 'react'

import relicData from '@/data/leagues-ii/relics.json'
import regionSkillGradeData from '@/data/leagues-ii/region-skill-grades.json'
import { Progress } from '@/components/ui/progress'
import { usePersistedPicksState } from '@/hooks/use-persisted-picks-state'
import {
  GUARANTEED_REGION_IDS,
  OPTIONAL_REGION_PICK_COUNT,
  RELIC_TIERS,
} from '@/lib/picks-state'
import {
  SKILLS,
  calculateSkillResults,
  type RegionSkillGrades,
  type Relic,
  type SkillResult,
} from '@/lib/skill-coverage'
import { cn } from '@/lib/utils'
import { PickerHeader } from '@/pages/picks/components/PickerHeader'
import { RegionOutlineMap } from '@/pages/picks/components/RegionOutlineMap'
import { RelicSelector } from '@/pages/picks/components/RelicSelector'
import { LEAGUE_OPTIONS } from '../../../shared/league-options'

const GUARANTEED_REGION_OPTION_ID_SET = new Set<string>(
  GUARANTEED_REGION_IDS,
)
const relics = relicData.Relics as Relic[]
const relicByName = new Map(relics.map((relic) => [relic.name, relic]))
const regionGrades = regionSkillGradeData.regions as RegionSkillGrades[]
const regionGradeById = new Map(
  regionGrades.map((region) => [region.id, region]),
)
const regionOptions = [...LEAGUE_OPTIONS.regions].sort(
  (left, right) =>
    Number(GUARANTEED_REGION_OPTION_ID_SET.has(right.id)) -
    Number(GUARANTEED_REGION_OPTION_ID_SET.has(left.id)),
)

function getRegionGradesForOptions(regionOptionIds: readonly string[]) {
  const selectedOptionIdSet = new Set(regionOptionIds)

  return regionOptions
    .filter(({ id }) => selectedOptionIdSet.has(id))
    .flatMap(({ regionIds }) => regionIds)
    .map((regionId) => regionGradeById.get(regionId))
    .filter((region): region is RegionSkillGrades => Boolean(region))
}

function SkillCell({
  label,
  result,
  skill,
}: {
  label: string
  result: SkillResult
  skill: string
}) {
  return (
    <div className="flex items-center gap-3 border-b py-2.5" role="listitem">
      <img
        alt=""
        aria-hidden
        className={cn('size-7 shrink-0 object-contain', !result.grade && 'grayscale opacity-45')}
        height={32}
        src={`/skills/${skill}.png`}
        width={32}
      />
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-ui leading-snug font-semibold">{label}</p>
        <p className="m-0 truncate text-meta text-muted-foreground">
          {result.sourceName ?? 'No relic option'}
        </p>
      </div>
      <span
        aria-label={result.grade ? `Grade ${result.grade}` : 'No grade'}
        className={cn(
          'text-ui font-bold',
          result.isSolved ? 'text-success' : 'text-muted-foreground',
        )}
      >
        {result.grade ?? '—'}
      </span>
    </div>
  )
}

function useSkillCoverage() {
  const { picksState, updatePicksState } = usePersistedPicksState()
  const selectedRelicIds = [
    ...Object.values(picksState.selectedRelics),
    picksState.selectedRejuvenatedRelic,
  ].filter(Boolean)
  const selectedRegionOptionIds = picksState.selectedRegionIds
  const selectedRelics = useMemo(
    () => {
      const selectedIdSet = new Set(selectedRelicIds)
      return RELIC_TIERS
        .flatMap(({ options }) => options)
        .filter(({ id }) => selectedIdSet.has(id))
        .map(({ label }) => relicByName.get(label))
        .filter((relic): relic is Relic => Boolean(relic))
    },
    [selectedRelicIds],
  )
  const selectedRegionGrades = useMemo(
    () => getRegionGradesForOptions(selectedRegionOptionIds),
    [selectedRegionOptionIds],
  )
  const results = useMemo(
    () => calculateSkillResults(selectedRelics, selectedRegionGrades),
    [selectedRegionGrades, selectedRelics],
  )
  const solvedCount = Array.from(results.values()).filter(
    ({ isSolved }) => isSolved,
  ).length
  const selectedOptionalRegionCount = selectedRegionOptionIds.filter(
    (regionId) => !GUARANTEED_REGION_OPTION_ID_SET.has(regionId),
  ).length

  return {
    results,
    selectedOptionalRegionCount,
    selectedRejuvenatedRelic: picksState.selectedRejuvenatedRelic,
    selectedRegionOptionIds,
    selectedRelicsByTier: picksState.selectedRelics,
    solvedCount,
    updatePicksState,
  }
}

function SkillCoveragePanel({
  results,
  solvedCount,
}: {
  results: Map<string, SkillResult>
  solvedCount: number
}) {
  return (
    <div
      aria-live="polite"
      className="border-t pt-8"
    >
      <h2 className="m-0 font-display text-2xl font-semibold">Skill coverage</h2>
      <p className="m-0 mt-1 text-meta text-muted-foreground">
        {solvedCount} of {SKILLS.length} skills solved
      </p>
      <Progress className="mt-4" max={SKILLS.length} value={solvedCount} />

      <div className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3" role="list">
        {SKILLS.map(([skill, label]) => (
          <SkillCell
            key={skill}
            label={label}
            result={results.get(skill)!}
            skill={skill}
          />
        ))}
      </div>
    </div>
  )
}

export function SkillingSolver() {
  const {
    results,
    selectedOptionalRegionCount,
    selectedRejuvenatedRelic,
    selectedRegionOptionIds,
    selectedRelicsByTier,
    solvedCount,
    updatePicksState,
  } = useSkillCoverage()
  return (
    <section data-ui className="leagues-picker not-prose flex flex-col gap-10">
        <RelicSelector
          onChange={(selectedRelics) => updatePicksState({ selectedRelics })}
          onRejuvenatedRelicChange={(selectedRejuvenatedRelic) =>
            updatePicksState({ selectedRejuvenatedRelic })
          }
          selectedRejuvenatedRelic={selectedRejuvenatedRelic}
          selectedRelics={selectedRelicsByTier}
        />

        <div>
          <PickerHeader
            canReset={selectedOptionalRegionCount > 0}
            onReset={() =>
              updatePicksState({ selectedRegionIds: [...GUARANTEED_REGION_IDS] })
            }
            progress={`${selectedOptionalRegionCount} of ${OPTIONAL_REGION_PICK_COUNT} optional regions selected`}
            resetLabel="Reset region picks"
            title="2. Choose up to three optional regions"
          />
          <div className="mt-4">
            <RegionOutlineMap
              onSelectedRegionIdsChange={(selectedRegionIds) =>
                updatePicksState({ selectedRegionIds })
              }
              selectedRegionIds={selectedRegionOptionIds}
              showHeader={false}
            />
          </div>
        </div>

      <SkillCoveragePanel results={results} solvedCount={solvedCount} />
    </section>
  )
}
