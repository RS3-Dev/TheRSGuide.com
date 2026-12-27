import { Dices } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

export type PickerSpinAction = {
  disabled?: boolean
  isSpinning: boolean
  label: string
  onSpin: () => void
}

export function PickerSpinButton({
  disabled,
  isSpinning,
  label,
  onSpin,
}: PickerSpinAction) {
  return (
    <Button
      aria-label={isSpinning ? 'Spinning next choice' : label}
      disabled={disabled || isSpinning}
      onClick={onSpin}
      type="button"
    >
      {isSpinning ? <Spinner /> : <Dices />}
      {label}
    </Button>
  )
}
