import { Download, Link2, LoaderCircle } from 'lucide-react'
import { FaDiscord, FaTwitter } from 'react-icons/fa'

import { Button } from '@/components/ui/button'
import type { ShareStatus } from '../hooks/useShareBuild'

type ShareDialogActionsProps = {
  isMapReady: boolean
  isShareReady: boolean
  onCopyLink: () => void
  onDiscord: () => void
  onDownload: () => void
  onRetry: () => void
  onTwitter: () => void
  shareStatus: ShareStatus
}

export function ShareDialogActions({
  isMapReady,
  isShareReady,
  onCopyLink,
  onDiscord,
  onDownload,
  onRetry,
  onTwitter,
  shareStatus,
}: ShareDialogActionsProps) {
  const isPreparing = shareStatus === 'preparing' || shareStatus === 'creating'

  return (
    <footer
      aria-busy={isPreparing}
      className="flex flex-wrap justify-end gap-2 border-t px-4 py-3"
    >
      <Button
        size="lg"
        variant="outline"
        disabled={!isShareReady}
        onClick={onDiscord}
        type="button"
      >
        <FaDiscord aria-hidden className="size-4" /> Discord
      </Button>
      <Button
        size="lg"
        variant="outline"
        disabled={!isShareReady}
        onClick={onTwitter}
        type="button"
      >
        <FaTwitter aria-hidden className="size-4" /> Twitter
      </Button>
      <Button
        size="lg"
        variant="outline"
        disabled={!isMapReady || isPreparing}
        onClick={shareStatus === 'error' ? onRetry : onCopyLink}
        type="button"
      >
        {isPreparing ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <Link2 className="size-4" />
        )}
        {!isMapReady || shareStatus === 'preparing'
          ? 'Preparing'
          : shareStatus === 'creating'
            ? 'Creating'
            : shareStatus === 'error'
              ? 'Retry Share'
              : 'Copy Link'}
      </Button>
      <Button
        size="lg"
        disabled={!isMapReady}
        onClick={onDownload}
        type="button"
      >
        <Download className="size-4" /> Download Image
      </Button>
    </footer>
  )
}

