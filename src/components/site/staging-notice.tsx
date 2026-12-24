import { useLocation } from 'react-router'

import { resolveDeploymentRole } from '@/lib/deployment-role'

type StagingNoticeProps = {
  deploymentRole?: string
}

/** Stays on screen, so nobody mistakes an unfinished guide for the live one. */
function StagingNotice({
  deploymentRole = import.meta.env.VITE_DEPLOYMENT_ROLE,
}: StagingNoticeProps) {
  const { pathname } = useLocation()

  if (resolveDeploymentRole(deploymentRole) !== 'staging') return null

  return (
    <aside
      aria-label="Staging site"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 print:hidden"
    >
      <p className="pointer-events-auto m-0 rounded-lg border border-primary/40 bg-card/95 px-4 py-2 text-center text-sm leading-5 text-foreground shadow-lg backdrop-blur-xl">
        <strong>Staging site.</strong> Guides here may be unfinished.{' '}
        <a
          className="font-bold whitespace-nowrap text-primary underline underline-offset-3"
          href={`https://thersguide.com${pathname}`}
        >
          View the live page
        </a>
      </p>
    </aside>
  )
}

export { StagingNotice }
