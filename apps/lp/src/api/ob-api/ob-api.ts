import type { GetTokenPricesResult, Stats } from '@/lib/types'

export const getStats = (): Promise<Stats> =>
  fetch('https://bartio.internal.oogabooga.io/index/stats').then((res) =>
    res.json(),
  )

export const getTokenPrices = (): Promise<GetTokenPricesResult> =>
  fetch(`https://bartio.internal.oogabooga.io/route/price/v1/80084`).then(
    (res) => res.json(),
  )
