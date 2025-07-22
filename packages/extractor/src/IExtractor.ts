import type { Token } from '@oogabooga/graph/currency'
import type { PoolCode } from '@oogabooga/graph/router'

export interface IExtractor<T extends PoolCode> {
  start(): Promise<void>
  getPoolsBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): { prefetched: PoolCode[]; fetching: PoolCode[] }

  getCurrentPoolCodes(): T[]
}
