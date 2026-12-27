import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DEFAULT_BUILD_NAME } from '../../../../shared/share-contract'

type ShareDialogHeaderProps = {
  buildName: string
  onClose: () => void
}

export function ShareDialogHeader({
  buildName,
  onClose,
}: ShareDialogHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
      <div className="min-w-0">
        <h2
          className="m-0 font-display text-lg font-semibold text-card-foreground"
          id="share-build-title"
        >
          {buildName.trim() || DEFAULT_BUILD_NAME}
        </h2>
      </div>
      <Button
        aria-label="Close share preview"
        onClick={onClose}
        size="icon-lg"
        type="button"
        variant="ghost"
      >
        <X aria-hidden />
      </Button>
    </header>
  )
}

