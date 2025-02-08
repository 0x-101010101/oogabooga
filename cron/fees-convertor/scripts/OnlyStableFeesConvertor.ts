import { isSameAddress } from '@oogabooga/core'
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
  ): Promise<
    NonNullable<Awaited<ReturnType<typeof this.getSwapRoutes>>>[] | null
  > {
    const { balance, token } = tokenInfo

    if (isSameAddress(token, this.stableToken)) {
      return [] // directly transfer stable token
    }
    {
      // swap entire amount to stable
      const route = await this.getSwapRoutes(
        token,
        balance,
        this.stableToken,
        this.feeCollector,
      )

      if (route) return [route]
    }

    return null
  }
}
