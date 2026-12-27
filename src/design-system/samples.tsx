import type { ReactNode } from 'react'

import { DataTable } from '@/components/data-table/data-table'
import { BlessingDisplay } from '@/components/mdx/blessing-display'
import { CombatStyleAnalysis } from '@/components/mdx/combat-style-analysis'
import { GearRecommendations } from '@/components/mdx/gear-recommendations'
import { InteractiveLegend } from '@/components/mdx/interactive-legend'
import LeaguesRegionMap from '@/components/mdx/leagues-region-map'
import { PlayerSearch } from '@/components/mdx/player-search'
import { Callout, Cards, DocCard, TableScroll, proseComponents } from '@/components/mdx/prose'
import { QuestRequirements } from '@/components/mdx/quest-requirements'
import { RecurringActivitiesTool } from '@/components/mdx/recurring-activities-tool'
import { RelicDisplay } from '@/components/mdx/relic-display'
import { SkillTrainingLookup } from '@/components/mdx/skill-training-lookup'
import { SkillingSolver } from '@/components/mdx/skilling-solver'
import { StaticBlessingPicks } from '@/components/mdx/static-blessing-picks'
import { StaticRelicPicks } from '@/components/mdx/static-relic-picks'
import { Step, Steps } from '@/components/mdx/steps'
import { UnderConstruction } from '@/components/mdx/under-construction'
import type { DataTableConfig } from '@/lib/data-table-config'
import LeaguesPicker from '@/pages/picks/picks'
import LeaguesRandomizer from '@/pages/randomizer/randomizer'

const { a: Link, blockquote: Quote, h2: H2, h3: H3, ul: List, li: Item } = proseComponents

const abilityTable: DataTableConfig = {
  title: 'Melee abilities',
  rowId: 'ability',
  sortable: true,
  search: true,
  columns: [
    { key: 'ability', emphasis: true },
    { key: 'type', filter: true },
    { key: 'level', align: 'right' },
  ],
  rows: [
    { ability: 'Adaptive Strike', type: 'Basic', level: 7 },
    { ability: 'Rend', type: 'Basic', level: 18 },
    { ability: 'Backhand', type: 'Basic', level: 31 },
    { ability: 'Punish', type: 'Basic', level: 60 },
  ],
}

export type Sample = {
  /** Name authors use in MDX. */
  name: string
  render: () => ReactNode
  /** Reacts to loaded player data. */
  usesPlayer?: boolean
}

/** Every sample reuses text and data already on the site. */
export const samples: readonly Sample[] = [
  {
    name: 'Text',
    render: () => (
      <>
        <H2>Conditional Damage</H2>
        <p>
          Unlocked at level <strong>60</strong>, Punish slashes at the target unexpectedly dealing{' '}
          <strong>110%-130%</strong> damage with a <strong>24s</strong> cooldown. Read more
          in <Link href="/guides/melee">Melee</Link>.
        </p>
        <H3>Adaptive Strike</H3>
        <p>The ability changes based on your equipped weapon:</p>
        <List>
          <Item><strong>2h</strong>: Swipe your weapon in front of you</Item>
          <Item><strong>Dual Wield</strong>: Strike at the target with both weapons</Item>
        </List>
        <Quote>
          <p>Can be upgraded to <strong>Greater Barge</strong> via an ability codex.</p>
        </Quote>
      </>
    ),
  },
  {
    name: 'Callout',
    render: () => (
      <>
        <Callout type="note"><p>This ability is obtained via a codex unlock at level 92.</p></Callout>
        <Callout type="tip"><p>Drag ability books onto your action bars from the top left of the screen.</p></Callout>
        <Callout type="warning" title="Before you start"><p>This boss can't be safe-spotted.</p></Callout>
      </>
    ),
  },
  {
    name: 'Cards',
    render: () => (
      <Cards>
        <DocCard title="Early Game Progression" href="/guides/early-game" />
        <DocCard title="Skill Training Guide" href="/guides/skill-training" />
        <DocCard title="Learn more about RuneScape" href="https://runescape.wiki" />
        <DocCard title="Official RuneScape Website" href="https://www.runescape.com" />
      </Cards>
    ),
  },
  { name: 'QuestRequirements', usesPlayer: true, render: () => <QuestRequirements questName="Plague's End" /> },
  { name: 'SkillTrainingLookup', usesPlayer: true, render: () => <SkillTrainingLookup /> },
  { name: 'GearRecommendations', usesPlayer: true, render: () => <GearRecommendations /> },
  {
    name: 'CombatStyleAnalysis',
    render: () => (
      <CombatStyleAnalysis
        metrics={[
          { label: 'Ease of Use', rating: 7 },
          { label: 'Early Game Power', rating: 8 },
          { label: 'Late Game Power', rating: 10 },
        ]}
      />
    ),
  },
  { name: 'RecurringActivitiesTool', render: () => <RecurringActivitiesTool /> },
  { name: 'DataTable', render: () => <DataTable config={abilityTable} /> },
  {
    name: 'TableScroll',
    render: () => (
      <TableScroll>
        <table>
          <thead><tr><th>Ability</th><th>Damage</th><th>Cooldown</th></tr></thead>
          <tbody>
            <tr><td>Punish</td><td>110%-130%</td><td>24s</td></tr>
            <tr><td>Backhand</td><td>95%-105%</td><td>15s</td></tr>
          </tbody>
        </table>
      </TableScroll>
    ),
  },
  { name: 'PlayerSearch', usesPlayer: true, render: () => <PlayerSearch /> },
  {
    name: 'InteractiveLegend',
    render: () => (
      <InteractiveLegend
        baseImage="https://media.thersguide.com/compressed/abilities/wm1.jpg"
        items={[
          {
            id: 'type', name: 'Type', description: 'Displays the name and type of ability',
            hoverImage: 'https://media.thersguide.com/compressed/abilities/wm2.jpg',
          },
          {
            id: 'cooldown', name: 'Cooldown', description: "Displays the ability's cooldown",
            hoverImage: 'https://media.thersguide.com/compressed/abilities/wm3.jpg',
          },
        ]}
      />
    ),
  },
  {
    name: 'Steps',
    render: () => (
      <Steps>
        <Step>Skip basic challenges by speaking to Challenge Mistress Fara</Step>
        <Step>Complete the Archaeology tutorial at the Varrock Dig Site</Step>
      </Steps>
    ),
  },
  { name: 'UnderConstruction', render: () => <UnderConstruction /> },
  { name: 'RelicDisplay', render: () => <RelicDisplay tier={1} points={0} /> },
  {
    name: 'StaticRelicPicks',
    render: () => (
      <StaticRelicPicks picks={{ 1: 'Endless Harvest', 2: 'Superheated', 3: 'Voidwalker', 4: 'Crystal Grace' }} />
    ),
  },
  { name: 'BlessingDisplay', render: () => <BlessingDisplay tier={1} /> },
  { name: 'StaticBlessingPicks', render: () => <StaticBlessingPicks picks={{ 1: 'Chaos', 2: 'Order', 3: 'Chaos' }} /> },
  { name: 'LeaguesRegionMap', render: () => <LeaguesRegionMap /> },
  { name: 'LeaguesPicker', render: () => <LeaguesPicker /> },
  { name: 'LeaguesRandomizer', render: () => <LeaguesRandomizer /> },
  { name: 'SkillingSolver', render: () => <SkillingSolver /> },
]
