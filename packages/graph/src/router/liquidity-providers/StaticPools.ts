/* eslint-disable @typescript-eslint/no-empty-function */
import type { ChainId } from '../../chain/constants.js'
import type { PoolCode } from '../pool-codes/index.js'

export const getStaticPoolCodes = (_chainId: ChainId): PoolCode[] => {
  return []
}

export const getStaticProviderCount = (chainId: ChainId): number => {
  return [
    ...new Set(
      getStaticPoolCodes(chainId).map((poolCode) => poolCode.liquidityProvider),
    ),
  ].length
}
