import type { AddressSet } from '@oogabooga/core'
import type { Address } from 'viem'

export type RouterConfig = {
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
  newPricing: boolean
  /** leave undefined to disable */
  competitorFee?: {
    code: number
    feePercentage: number
  }
}
