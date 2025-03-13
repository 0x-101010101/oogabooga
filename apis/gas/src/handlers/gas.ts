import { safeErrorStr, safeResult } from '@oogabooga/core'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { Eip1559GasEstimator as gasEstimator } from '@oogabooga/gas-estimator/src/gasEstimators/eip1559GasEstimator'
import type { ChainId } from '@oogabooga/graph'
import { CACHE_DURATION, getClient, isGasApiSupportedChainId } from '../config'
import type { GasCacheResponse } from '../types'
import { gasQuerySchema } from './schema'

const cachedGasResult: Map<number, GasCacheResponse> = new Map()
const lock: Set<number> = new Set()

const fetchGasPricesOnChain = async (chainId: ChainId) => {
  const [historyErr, history] = await gasEstimator.fetchFeeData(
    getClient(chainId),
  )
  if (historyErr) return safeErrorStr(historyErr)

  const [gasPricesError, gasResult] = gasEstimator.estimateGasFeeAllTiers({
    feeHistory: history.feeHistory,
    baseFeePerGas: history.baseFeePerGas,
    chainId,
  })

  if (gasPricesError) return safeErrorStr(gasPricesError)
  return safeResult(gasResult)
}

export const gas = new Elysia().get(
  '/gas-prices',
  async ({ set, error, query: { chainId } }) => {
    set.headers['cache-control'] = 'no-store, s-maxage=200'

    if (!isGasApiSupportedChainId(chainId)) {
      return error(422, '[GAS API]: Unsupported chainId')
    }

    const cachedGas = cachedGasResult.get(chainId)
    if (cachedGas && Date.now() < cachedGas.timestamp + CACHE_DURATION) {
      return cachedGas.gasResult
    }

    if (lock.has(chainId)) {
      if (cachedGas) return cachedGas.gasResult
      // handle server start edge case if cache not defined yet
      const [gasError, gasResult] = await fetchGasPricesOnChain(chainId)
      return gasError ? error(400, gasError) : gasResult
    }

    lock.add(chainId)

    try {
      const [gasPricesError, gasResult] = await fetchGasPricesOnChain(chainId)
      if (gasPricesError) {
        logger.error('[Gas API]: ', gasPricesError)
        return error(400, gasPricesError)
      }

      cachedGasResult.set(chainId, { timestamp: Date.now(), gasResult })
      return gasResult
    } finally {
      lock.delete(chainId)
    }
  },
  { query: gasQuerySchema },
)
