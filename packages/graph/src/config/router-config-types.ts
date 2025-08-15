import type { Address } from 'viem'

export type RouterConfig = {
  blacklistPools: Address[]
  gasLimit?: {
    /** Used to trim edges during routing */
    beforeMargin: number
    /** Hard limit to determine final gas returned for swap */
    hardLimit: number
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
