import { safeErrorStr, safeResult } from '@oogabooga/core'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { Eip1559GasEstimator as gasEstimator } from '@oogabooga/gas-estimator/src/gasEstimators/eip1559GasEstimator'
import {
  clientMap,
  type GasApiSupportedChainId,
  isGasApiSupportedChainId,
} from '../config'
import type { GasFeesCacheResponse, GasPriceCacheResponse } from '../types'
import { gasQuerySchema } from './schema'

const cachedGasPriceResult: Map<number, GasPriceCacheResponse> = new Map()
const cachedGasFeeResult: Map<number, GasFeesCacheResponse> = new Map()

const feeLock: Set<number> = new Set()
const priceLock: Set<number> = new Set()

const fetchGasPriceOnChain = async (chainId: GasApiSupportedChainId) => {
  const publicClient = clientMap[chainId].client
  const gasPrice = await publicClient.getGasPrice()
  if (!gasPrice) return safeErrorStr('[Gas API]: Failed to get gas price')
  return safeResult({ gasPrice })
}

const fetchGasFeesOnChain = async (chainId: GasApiSupportedChainId) => {
  const [historyErr, history] = await gasEstimator.fetchFeeData(
    clientMap[chainId].client,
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

export const gas = new Elysia()
  .get(
    '/gas-price',
    async ({ set, status, query: { chainId } }) => {
      set.headers['cache-control'] = 'no-store, s-maxage=200'

      if (!isGasApiSupportedChainId(chainId)) {
        return status(422, '[GAS API]: Unsupported chainId')
      }

      const cachedGasPrice = cachedGasPriceResult.get(chainId)
      const cacheDuration = clientMap[chainId].cacheDuration
      if (
        cachedGasPrice &&
        Date.now() < cachedGasPrice.timestamp + cacheDuration
      ) {
        return cachedGasPrice.gasResult
      }

      if (priceLock.has(chainId)) {
        if (cachedGasPrice) return cachedGasPrice.gasResult

        const [gasError, gasResult] = await fetchGasPriceOnChain(chainId)
        return gasError ? status(400, gasError) : gasResult
      }

      priceLock.add(chainId)

      try {
        const [gasPricesError, gasResult] = await fetchGasPriceOnChain(chainId)
        if (gasPricesError) {
          logger.error('[Gas API]: ', gasPricesError)
          return status(400, gasPricesError)
        }

        cachedGasPriceResult.set(chainId, { timestamp: Date.now(), gasResult })
        return gasResult
      } finally {
        priceLock.delete(chainId)
      }
    },
    { query: gasQuerySchema },
  )
  .get(
    '/gas-fees',
    async ({ set, status, query: { chainId } }) => {
      set.headers['cache-control'] = 'no-store, s-maxage=200'

      if (!isGasApiSupportedChainId(chainId)) {
        return status(422, '[GAS API]: Unsupported chainId')
      }

      const cachedGas = cachedGasFeeResult.get(chainId)
      const cacheDuration = clientMap[chainId].cacheDuration
      if (cachedGas && Date.now() < cachedGas.timestamp + cacheDuration) {
        return cachedGas.gasResult
      }

      if (feeLock.has(chainId)) {
        if (cachedGas) return cachedGas.gasResult
        const [gasError, gasResult] = await fetchGasFeesOnChain(chainId)
        return gasError ? status(400, gasError) : gasResult
      }

      feeLock.add(chainId)

      try {
        const [gasPricesError, gasResult] = await fetchGasFeesOnChain(chainId)
        if (gasPricesError) {
          logger.error('[Gas API]: ', gasPricesError)
          return status(400, gasPricesError)
        }

        cachedGasFeeResult.set(chainId, { timestamp: Date.now(), gasResult })
        return gasResult
      } finally {
        feeLock.delete(chainId)
      }
    },
    { query: gasQuerySchema },
  )
