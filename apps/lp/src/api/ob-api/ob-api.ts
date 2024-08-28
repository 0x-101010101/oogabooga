import { GetTokenPricesResult, Stats, Token } from '@/lib/types'

export const getStats = (): Promise<Stats> =>
  fetch('https://bartio.internal.oogabooga.io/index/stats').then((res) =>
    res.json(),
  )

export const getTokenList = (): Promise<Token[]> =>
  fetch('https://token-list-production.up.railway.app/').then((res) =>
    res.json(),
  )

export const getTokenPrices = (
  chainId: number,
): Promise<GetTokenPricesResult> =>
  fetch(`https://bartio.internal.oogabooga.io/route/price/v1/80084`).then(
    (res) => res.json(),
  )
