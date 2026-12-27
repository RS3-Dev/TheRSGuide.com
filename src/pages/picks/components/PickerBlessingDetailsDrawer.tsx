import type { BlessingItem } from '@/components/mdx/blessing-display'
import { PickerDetailsDrawer } from './PickerDetailsDrawer'

type PickerBlessingDetailsDrawerProps = {
  blessing: BlessingItem | null
  onOpenChange: (open: boolean) => void
}

export function PickerBlessingDetailsDrawer({
  blessing,
  onOpenChange,
}: PickerBlessingDetailsDrawerProps) {
  return (
    <PickerDetailsDrawer
      closeLabel="Close blessing details"
      item={blessing}
      onOpenChange={onOpenChange}
      subtitle={blessing ? `Tier ${blessing.tier} ${blessing.path} blessing` : ''}
    />
  )
}
