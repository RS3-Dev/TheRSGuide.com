import { expect, it, vi } from 'vitest'
import { preventIndexing } from './staging.mjs'

it('blocks indexing on staging only', () => {
  const res = { setHeader: vi.fn() }
  for (const role of [undefined, '', 'primary', 'failover']) preventIndexing(res, role)
  expect(res.setHeader).not.toHaveBeenCalled()

  preventIndexing(res, ' Staging ')
  expect(res.setHeader).toHaveBeenCalledWith('x-robots-tag', 'noindex, nofollow')
})
