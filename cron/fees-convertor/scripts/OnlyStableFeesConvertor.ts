import { isSameAddress } from '@oogabooga/core'
import { getSwapRoutes } from '@oogabooga/swap-helper'
import { MAX_SLIPPAGE, PRICE_IMPACT_THRESHOLD, PUBLIC_API_URL } from '../config'
import type { TokenSwapInfo } from '../types'
import { FeesConvertor } from './FeesConvertor'

export class OnlyStableFeesConvertor extends FeesConvertor {
  /**
   * Map typescript enum value to solidity enum value
   * @param tokenInfo Object that contains the metadata about a token that should be swapped
   * @returns Array of swap parameters that will be used for swap call inside OBFeeManager contract
   */
  override async getSwapParams(
    tokenInfo: TokenSwapInfo,
  ): Promise<NonNullable<Awaited<ReturnType<typeof getSwapRoutes>>>[] | null> {
    const { balance, token } = tokenInfo

    if (isSameAddress(token, this.stableToken)) {
      return [] // directly transfer stable token
    }
    // swap entire amount to stable
    const route = await getSwapRoutes({
      token,
      amount: balance,
      tokenOut: this.stableToken,
      to: this.feeCollector,
      chainId: this.chainId,
      publicApiUrl: PUBLIC_API_URL,
      maxSlippage: MAX_SLIPPAGE,
      priceImpactThreshold: PRICE_IMPACT_THRESHOLD,
    })

    if (route) return [route]

    return null
  }
}
