import { logger } from '@oogabooga/core/logger'
import BigNumber from 'bignumber.js'
import {
  DEFAULT_GAS_PRICE,
  GWEI,
  GWEI_PRECISION,
  MULTIPLIERS,
} from '../../config/constants'
import type { RpcCaller } from '../../rpc'
import type {
  GasPrice,
  GasPriceKey,
  GetGasPriceFromRespInput,
  LegacyOptions,
  LegacyOptionsPayload,
} from '../../types/legacyTypes'

export class LegacyGasEstimaor {
  public lastGasPrice: GasPrice | undefined
  public configuration: Required<LegacyOptions>
  private readonly fetcher: RpcCaller

  constructor({ fetcher, ...options }: LegacyOptionsPayload) {
    this.fetcher = fetcher
    this.configuration = { ...options }
  }

  static getMedianGasPrice(gasPrices: GasPrice[]): GasPrice {
    const medianGasPrice: GasPrice = DEFAULT_GAS_PRICE

    const results: Record<GasPriceKey, number[]> = {
      instant: [],
      fast: [],
      standard: [],
      low: [],
    }

    for (const gasPrice of gasPrices) {
      results['instant'].push(gasPrice.instant)
      results['fast'].push(gasPrice.fast)
      results['standard'].push(gasPrice.standard)
      results['low'].push(gasPrice.low)
    }

    for (const type of Object.keys(medianGasPrice) as (keyof GasPrice)[]) {
      const allPrices = results[type].sort((a, b) => a - b)
      if (allPrices.length === 1) {
        medianGasPrice[type] = allPrices[0]
        continue
      } else if (allPrices.length === 0) {
        continue
      }
      const isEven = allPrices.length % 2 === 0
      const middle = Math.floor(allPrices.length / 2)
      medianGasPrice[type] = isEven
        ? (allPrices[middle - 1] + allPrices[middle]) / 2.0
        : allPrices[middle]
    }

    return LegacyGasEstimaor.normalize(medianGasPrice)
  }

  static getMultipliedPrices(gasPrice: number): GasPrice {
    return {
      instant: gasPrice * MULTIPLIERS.instant,
      fast: gasPrice * MULTIPLIERS.fast,
      standard: gasPrice * MULTIPLIERS.standard,
      low: gasPrice * MULTIPLIERS.low,
    }
  }

  static normalize(_gas: GasPrice): GasPrice {
    const format = {
      groupSeparator: '',
      decimalSeparator: '.',
    }

    const gas: GasPrice = { ..._gas }
    for (const type of Object.keys(gas) as (keyof GasPrice)[]) {
      gas[type] = Number(
        new BigNumber(gas[type]).toFormat(GWEI_PRECISION, format),
      )
    }

    return gas
  }

  static getCategorize(gasPrice: number): GasPrice {
    return LegacyGasEstimaor.normalize(
      LegacyGasEstimaor.getMultipliedPrices(gasPrice),
    )
  }

  static getGasPriceFromResponse(payload: GetGasPriceFromRespInput): number {
    const { response, fetcherName, denominator = GWEI } = payload
    let fastGasPrice = new BigNumber(response)
    if (fastGasPrice.isZero()) {
      throw new Error(`${fetcherName} provides corrupted values`)
    }
    fastGasPrice = fastGasPrice.div(denominator)
    return fastGasPrice.toNumber()
  }

  public async fetchGasPriceFromRpc(): Promise<number> {
    try {
      const { result } = await this.fetcher.call<{ result: string | number }>({
        params: [],
        method: 'eth_gasPrice',
      })

      if (result) {
        return LegacyGasEstimaor.getGasPriceFromResponse({
          fetcherName: 'Default RPC',
          response: result,
        })
      }

      throw new Error(`Fetch gasPrice from default RPC failed..`)
    } catch (e: any) {
      logger.error('Error', e.message)
      throw new Error('Default RPC is down. Probably a network error.')
    }
  }

  public async gasPrices(fallbackGasPrices?: GasPrice): Promise<GasPrice> {
    if (!this.lastGasPrice) {
      this.lastGasPrice =
        fallbackGasPrices || this.configuration.fallbackGasPrices
    }
    try {
      const fastGas = await this.fetchGasPriceFromRpc()
      this.lastGasPrice = LegacyGasEstimaor.getCategorize(fastGas)
      return this.lastGasPrice
    } catch (error: any) {
      logger.error(
        'Failed to fetch gas prices from default RPC. Last known gas will be returned',
        error,
      )
    }
    return LegacyGasEstimaor.normalize(this.lastGasPrice)
  }
}
