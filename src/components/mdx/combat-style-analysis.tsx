import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Metric {
  label: string
  rating: number
}

interface CombatStyleAnalysisProps {
  metrics: Metric[]
}

export function CombatStyleAnalysis({ metrics }: CombatStyleAnalysisProps) {
  return (
    <Card asChild>
      <dl aria-label="Combat style analysis" className="grid gap-2 px-4 py-3.5 text-ui">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="grid grid-cols-[minmax(8.5rem,1fr)_minmax(0,2fr)_2.5rem] items-center gap-3"
          >
            <dt>{metric.label}</dt>
            <dd className="contents">
              <span aria-hidden="true" className="flex gap-0.5">
                {Array.from({ length: 10 }, (_, index) => (
                  <span
                    key={index}
                    className={cn(
                      'h-1.5 flex-1',
                      index < metric.rating ? 'bg-primary' : 'bg-foreground/10',
                    )}
                  />
                ))}
              </span>
              <span className="text-right font-semibold tabular-nums">
                {metric.rating}<span className="font-normal text-muted-foreground">/10</span>
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
