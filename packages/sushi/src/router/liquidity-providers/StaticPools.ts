/* eslint-disable @typescript-eslint/no-empty-function */
import { ChainId } from '../../chain/constants.js'
import { BEND_POOLS } from '../../config/bend.js'
import {
  HONEYSWAP_ASSETS,
  HONEYSWAP_FACTORY_ADDRESS,
  HONEYSWAP_FEE,
  HONEYSWAP_HONEY,
} from '../../config/honeyswap.js'
import { BendPoolCode } from '../pool-codes/BendPool.js'
import { HoneySwapPoolCode } from '../pool-codes/HoneySwapPool.js'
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
      const honeySwapPoolCodes = HONEYSWAP_ASSETS[chainId].map(
        (asset) =>
          new HoneySwapPoolCode(
            HoneySwapPoolCode.createRPool(
              HONEYSWAP_FACTORY_ADDRESS[chainId],
              asset,
              HONEYSWAP_HONEY[chainId],
              HONEYSWAP_FEE,
            ),
            LiquidityProviders.HoneySwap,
          ),
      )
      // More pool codes place below...
      return [...bendPoolCodes, ...honeySwapPoolCodes]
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
