import type { ReactNode } from 'react'
import { Construction } from 'lucide-react'

import { proseFlowClassName } from '@/components/mdx/prose'
import { Card } from '@/components/ui/card'

interface UnderConstructionProps {
  children?: ReactNode
}

export function UnderConstruction({ children }: UnderConstructionProps) {
  const hasContent = children != null

  return (
    <section>
      <Card className="flex items-center gap-3 px-4 py-3.5">
        <Construction aria-hidden="true" className="size-[1.125rem] shrink-0 text-primary" />
        <p className="m-0 text-ui font-bold">
          {hasContent ? 'This page is currently under construction.' : 'Pages under construction'}
        </p>
      </Card>

      {hasContent && <div className={proseFlowClassName}>{children}</div>}
    </section>
  )
}
