import { useMemo, useState } from 'react'

import { proseFlowClassName } from '@/components/mdx/prose'
import { PlayerDataContext } from '@/components/player/player-data-context'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { samplePlayerContext } from '@/design-system/sample-player'
import { samples } from '@/design-system/samples'

const colors = [
  ['background', 'Page'],
  ['card', 'Component surface'],
  ['muted', 'Hover, selected'],
  ['border', 'Hairlines'],
  ['foreground', 'Text'],
  ['muted-foreground', 'Secondary text'],
  ['primary', 'Links, current item'],
  ['success', 'Done'],
  ['warning', 'Take care'],
  ['destructive', 'Not met, errors'],
] as const

const sizes = [
  ['font-display text-[1.75rem]', 'Heading 2', '28px'],
  ['font-display text-xl', 'Heading 3', '20px'],
  ['text-[1.0625rem]', 'Guide text', '17px'],
  ['text-ui', 'Component text (text-ui)', '15px'],
  ['text-meta', 'Component details (text-meta)', '13px'],
] as const

function DesignSystemPage() {
  const [playerLoaded, setPlayerLoaded] = useState(true)
  const player = useMemo(() => samplePlayerContext(playerLoaded), [playerLoaded])

  return (
    <main className="mx-auto grid max-w-[68rem] gap-12 px-6 py-10 lg:grid-cols-[11rem_minmax(0,50rem)]">
      <nav aria-label="Components" className="sticky top-24 hidden self-start lg:block">
        <ul className="m-0 grid list-none gap-1 p-0 text-meta">
          {samples.map(({ name }) => (
            <li key={name}>
              <a className="text-muted-foreground hover:text-foreground" href={`#${name}`}>{name}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="min-w-0">
        <h1 className="font-display text-4xl font-semibold">MDX components</h1>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {colors.map(([token, use]) => (
            <div key={token} className="flex items-center gap-3">
              <span className="size-9 shrink-0 rounded-sm border" style={{ background: `var(--${token})` }} />
              <span>
                <dt className="text-ui">{token}</dt>
                <dd className="m-0 text-meta text-muted-foreground">{use}</dd>
              </span>
            </div>
          ))}
        </dl>

        <dl className="mt-8 divide-y border-y">
          {sizes.map(([className, label, size]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className={className}>{label}</dt>
              <dd className="m-0 text-meta text-muted-foreground tabular-nums">{size}</dd>
            </div>
          ))}
        </dl>

        <Label className="mt-8 w-fit cursor-pointer text-ui font-normal">
          Show with a player loaded
          <Switch checked={playerLoaded} onCheckedChange={setPlayerLoaded} />
        </Label>

        <PlayerDataContext.Provider value={player}>
          {samples.map(({ name, render, usesPlayer }) => (
            <section key={`${name}-${usesPlayer && playerLoaded}`} id={name} className="mt-12 scroll-mt-20">
              <h2 className="border-b pb-2 font-mono text-ui text-muted-foreground">{name}</h2>
              <div className={proseFlowClassName}>{render()}</div>
            </section>
          ))}
        </PlayerDataContext.Provider>
      </div>
    </main>
  )
}

export { DesignSystemPage }
