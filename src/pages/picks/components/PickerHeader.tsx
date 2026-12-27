import { RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { PickerSpinButton, type PickerSpinAction } from './PickerSpinButton'

type PickerHeaderProps = {
  canReset: boolean
  onReset: () => void
  /** How far along the picks are, such as "3 of 8 tiers selected". */
  progress: string
  resetLabel: string
  spinAction?: PickerSpinAction
  title: ReactNode
}

/** Title, progress and actions above each set of picks. */
export function PickerHeader({
  canReset,
  onReset,
  progress,
  resetLabel,
  spinAction,
  title,
}: PickerHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div>
        <h2 className="m-0 font-display text-2xl font-semibold text-foreground">{title}</h2>
        <p className="m-0 mt-1 text-meta text-muted-foreground" role="status">{progress}</p>
      </div>
      <div className="flex gap-2">
        {spinAction && <PickerSpinButton {...spinAction} />}
        <Button
          aria-label={resetLabel}
          disabled={!canReset}
          onClick={onReset}
          type="button"
          variant="outline"
        >
          <RotateCcw aria-hidden />
          Reset
        </Button>
      </div>
    </div>
  )
}
