import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { OB_EXECUTOR_ADDRESS } from '@oogabooga/graph/config'
import { formatUnits } from 'viem'
import { DEFAULT_TIMEOUT, OPEN_OCEAN_BASE_URL } from '../../constants'
import type { TokenDecimalsCache } from '../../token-decimals-cache'
import type {
  AggregatorConnector,
  SwapQuoteParams,
  SwapQuoteResponse,
} from '../../types'
import {
  GAS_FETCH_TIMEOUT,
  type GasAPIClient,
  getGasAPIClient,
  type OpenOceanSupportedChainId,
  openOceanQuoteResponseSchema,
} from './types'

export class OpenOceanConnector implements AggregatorConnector {
  name = 'openOcean' as const

  gasAPIClient: GasAPIClient
  private readonly tokenDecimalsCache: TokenDecimalsCache

  constructor(
    readonly chain: OpenOceanSupportedChainId,
    readonly gasApiUrl: string,
    tokenDecimalsCache: TokenDecimalsCache,
  ) {
    this.gasAPIClient = getGasAPIClient(gasApiUrl)
    this.tokenDecimalsCache = tokenDecimalsCache
  }

  async getSwapQuote(params: SwapQuoteParams): SafePromise<SwapQuoteResponse> {
    const { tokenIn, tokenOut, amount, to, maxSlippage, timeout } = params
    const tokenInDecimals = await this.tokenDecimalsCache.getDecimals(tokenIn)

    if (tokenInDecimals === null) {
      const msg = `Failed to get decimals for token: ${tokenIn}`
      logger.error(msg, null, {
        tokenIn,
      })
      return safeError(new Error(msg))
    }

    const [errGas, respGas] = await safeTimeoutPromise(
      this.gasAPIClient.gas['gas-price'].get({
        query: {
          chainId: this.chain,
        },
      }),
      GAS_FETCH_TIMEOUT,
    )

    if (errGas || respGas.error) {
      logger.error(
        `[${this.name}]: Failed to fetch gas price`,
        errGas || new Error(respGas.error?.value),
        {
          chainId: this.chain,
        },
      )

      return safeError(errGas || new Error(respGas.error?.value))
    }

    const queryParams = new URLSearchParams({
      inTokenAddress: tokenIn,
      outTokenAddress: tokenOut,
      amount: formatUnits(amount, tokenInDecimals),
      slippage: (maxSlippage * 100).toString(),
      gasPrice: respGas.data.gasPrice.toString(),
      account: OB_EXECUTOR_ADDRESS[this.chain], // to is guaranteed to be non-null here, as we have a check in the getSwapQuote function
      referrer: '0xB009A55E7181fEe7f02BA80b85F0891945262351',
    })

    const requestUrl = `${OPEN_OCEAN_BASE_URL}/${this.chain}/swap?${queryParams}`
    logger.debug(`[${this.name}]: Making request to ${requestUrl}`)

    const [err, res] = await reliableFetchJson(
      openOceanQuoteResponseSchema,
      new Request(requestUrl),
      undefined,
      timeout ?? DEFAULT_TIMEOUT,
    )

    if (err || res.code !== 200 || !res.data) {
      const result = `[${this.name}]: Swap request failed`
      logger.warning(result, {
        tokenIn,
        tokenOut,
        amount,
        to,
        error: err,
      })
      return safeError(err || new Error('OpenOcean swap request failed'))
    }

    if (!res.data.to || !res.data.data) {
      return safeError(new Error('No execution data found'))
    }

    return safeResult({
      status: 'Success',
      amountIn: BigInt(res.data.inAmount),
      amountOut: BigInt(res.data.outAmount),
      fee: 0n,
      value: res.data.value ?? 0n,
      internalData: {
        internalRouterAddr: res.data.to,
        internalCalldata: res.data.data,
      },
      aggregator: this.name,
    })
  }
}
