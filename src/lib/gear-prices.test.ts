import { afterEach, expect, it, vi } from 'vitest'

import { fetchGearPrices } from './gear-prices'

const TORVA_BODY = 20139
const GLOVES = 55372

function stubApis(guide: () => Response) {
  const fetchMock = vi.fn(async (url: string) => url.includes('prices.runescape.wiki')
    ? Response.json({ data: {
        [TORVA_BODY]: { high: 54_000_000, highTime: 1, low: null, lowTime: null },
        [GLOVES]: { high: 3_000_000, highTime: 1, low: 9_000, lowTime: 1 },
      } })
    : guide())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => vi.unstubAllGlobals())

it('asks for all live prices at once and ignores a wild trade', async () => {
  const fetchMock = stubApis(() => Response.json({ [GLOVES]: { price: 8_000 } }))
  const { prices } = await fetchGearPrices()
  expect(prices.get(TORVA_BODY)).toBe(54_000_000)
  expect(prices.get(GLOVES)).toBe(9_000)
  expect(fetchMock.mock.calls.filter(([url]) => url === 'https://prices.runescape.wiki/api/v2/rs/latest')).toHaveLength(1)
})

it('still has live prices when guide prices are unavailable', async () => {
  stubApis(() => new Response(null, { status: 503 }))
  const { prices } = await fetchGearPrices()
  expect(prices.get(TORVA_BODY)).toBe(54_000_000)
  expect(prices.get(GLOVES)).toBe(3_000_000)
})
