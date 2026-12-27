import { useEffect, useState } from 'react'
import { z } from 'zod'

import { gearItemIds, livePrice } from '@/lib/gear-progression'

// The last instant buy and sell of every item: https://runescape.wiki/w/RuneScape:Real-time_Prices
const LIVE_PRICES_URL = 'https://prices.runescape.wiki/api/v2/rs/latest'
// Daily guide prices, only used to tell which live trade to believe.
const GUIDE_PRICES_URL = 'https://api.weirdgloop.org/exchange/history/rs/latest'
const MAX_GUIDE_ITEMS = 100
const KEEP_FOR_MS = 5 * 60 * 1000

const liveSchema = z.object({
  data: z.record(z.string(), z.object({ high: z.number().nullable(), low: z.number().nullable() })),
})
const guideSchema = z.record(z.string(), z.object({ price: z.number() }))

export type GearPrices = { prices: ReadonlyMap<number, number>; checkedAt: Date }
export type GearPricesState =
  | { status: 'loading' }
  | { status: 'error' }
  | ({ status: 'ready' } & GearPrices)

async function fetchJson(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Price request failed (${response.status})`)
  return response.json() as Promise<unknown>
}

async function fetchGuidePrices(ids: readonly number[]) {
  const batches = Array.from({ length: Math.ceil(ids.length / MAX_GUIDE_ITEMS) }, (_, index) =>
    ids.slice(index * MAX_GUIDE_ITEMS, (index + 1) * MAX_GUIDE_ITEMS)
  )
  const results = await Promise.all(batches.map(async (batch) =>
    guideSchema.parse(await fetchJson(`${GUIDE_PRICES_URL}?id=${encodeURIComponent(batch.join('|'))}`))
  ))
  return new Map(results.flatMap(Object.entries<{ price: number }>).map(([id, { price }]) => [Number(id), price]))
}

export async function fetchGearPrices(): Promise<GearPrices> {
  const [live, guide] = await Promise.all([
    fetchJson(LIVE_PRICES_URL).then((json) => liveSchema.parse(json).data),
    // Live prices still work without the guide price.
    fetchGuidePrices(gearItemIds).catch(() => new Map<number, number>()),
  ])
  const prices = new Map<number, number>()
  for (const id of gearItemIds) {
    const price = livePrice(live[id], guide.get(id))
    if (price !== undefined) prices.set(id, price)
  }
  return { prices, checkedAt: new Date() }
}

// Shared between styles, so switching doesn't ask again until the prices are old.
let latest: { request: Promise<GearPrices>; startedAt: number } | undefined

function requestGearPrices() {
  if (!latest || Date.now() - latest.startedAt > KEEP_FOR_MS) {
    const request = fetchGearPrices()
    const entry = { request, startedAt: Date.now() }
    request.catch(() => { if (latest === entry) latest = undefined })
    latest = entry
  }
  return latest.request
}

/** Live Grand Exchange prices by item ID, requested once `enabled`. */
export function useGearPrices(enabled: boolean): GearPricesState {
  const [state, setState] = useState<GearPricesState>({ status: 'loading' })

  useEffect(() => {
    if (!enabled) return
    let current = true
    requestGearPrices().then(
      (prices) => { if (current) setState({ status: 'ready', ...prices }) },
      () => { if (current) setState({ status: 'error' }) },
    )
    return () => { current = false }
  }, [enabled])

  return state
}
