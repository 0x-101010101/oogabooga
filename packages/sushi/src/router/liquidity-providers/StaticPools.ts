/* eslint-disable @typescript-eslint/no-empty-function */
import { ChainId } from '../../chain/constants.js'
import { BEND_POOLS } from '../../config/bend.js'
import { BendPoolCode } from '../pool-codes/BendPool.js'
import type { PoolCode } from '../pool-codes/index.js'
import { LiquidityProviders } from './LiquidityProvider.js'

export const getStaticPoolCodes = (chainId: ChainId): PoolCode[] => {
  switch (chainId) {
    case ChainId.BERACHAIN_BARTIO: {
      const bendPoolCodes = BEND_POOLS[chainId].map(
        ({ vault, baseToken, aToken }) =>
          new BendPoolCode(
            BendPoolCode.createRPool(vault, baseToken, aToken),
            LiquidityProviders.Bend,
          ),
      )
      // More pool codes place below...
      return [...bendPoolCodes]
    }
    default:
      return []
  }
}

export const getStaticProviderCount = (chainId: ChainId): number => {
  return [
    ...new Set(
      getStaticPoolCodes(chainId).map((poolCode) => poolCode.liquidityProvider),
    ),
  ].length
}
