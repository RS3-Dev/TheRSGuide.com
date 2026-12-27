import { Share2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type ShareSectionProps = {
  buildName: string
  completedPicks: number
  isReady: boolean
  onBuildNameChange: (name: string) => void
  onShare: () => void
  requiredPicks: number
}

export function ShareSection({
  buildName,
  completedPicks,
  isReady,
  onBuildNameChange,
  onShare,
  requiredPicks,
}: ShareSectionProps) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-4 border-t pt-6">
      {isReady ? (
        <div className="w-full sm:w-80">
          <Label className="mb-2 justify-between text-ui font-bold" htmlFor="build-name">
            Name your build
            <span className="text-meta font-normal text-muted-foreground">Optional</span>
          </Label>
          <Input
            className="h-9"
            id="build-name"
            maxLength={60}
            onChange={(event) => onBuildNameChange(event.target.value)}
            type="text"
            value={buildName}
          />
        </div>
      ) : (
        <div>
          <p className="m-0 text-ui font-bold" id="share-picks-requirement">
            Finish your picks before sharing
          </p>
          <p className="m-0 mt-0.5 text-meta text-muted-foreground" role="status">
            {completedPicks} of {requiredPicks} required picks complete
          </p>
        </div>
      )}
      <Button
        aria-describedby={!isReady ? 'share-picks-requirement' : undefined}
        className="px-4 text-ui font-semibold"
        disabled={!isReady}
        onClick={onShare}
        size="lg"
        type="button"
      >
        <Share2 aria-hidden />
        Share your picks
      </Button>
    </section>
  )
}
