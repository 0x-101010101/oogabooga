import type { AddressSet } from '@oogabooga/core'
import type { Address } from 'viem'
import type { PricingMode } from '../tines'

export type RouterConfig = {
  useAllTokenAsBase: boolean
  blacklistPools: Address[]
  gasLimit?: {
    /** Used to trim edges during routing */
    beforeMargin: number
    /** Hard limit to determine final gas returned for swap */
    hardLimit: number
  }
  /** Tokens that should apply additional gas margin if on route */
  gasMarginExceptions?: {
    tokens: AddressSet
    /** additional margin on top of existing number between 0 - 100 */
    margin: number
  }
  /** number between 0 - 100 */
  gasMargin: number
  pricingMode: PricingMode
  poolLiquidityFilter: PoolLiquidityFilter
  /** leave undefined to disable */
  swapFee?:
    | {
        /**
         * Competitor - used currently only for berachain to compare against competitor dexes
         */
        type: 'competitor'
        code: number
        feePercentage: number
        feeThreshold: bigint
      }
    | {
        /**
         * Constant - always applied percentage fee
         */
        type: 'constant'
        code: number
        feePercentage: number
      }
}

export type PoolLiquidityFilter = {
  /** minimum liquidity required for a pool to be considered on each side. Denoted in USD */
  minLiquidityUSD: number
  /** base token used to filter out low liquidity pools */
  stablePricingBase: Address
}
