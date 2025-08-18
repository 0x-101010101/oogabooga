import {
  getDebugClient,
  getUnlimitedBalanceStateOverrides,
  type RetryConfigParams,
  safeReliableTry,
  safeTimeoutPromise,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId, type LiquidityProviders } from '@oogabooga/graph'
import { SIMULATION_FROM } from '@oogabooga/graph/config'
import { RouteStatus } from '@oogabooga/graph/tines'
import type { Address, Hex, PublicClient } from 'viem'
import type { RouterAPIClient } from './config'
import { RPC_URL_HYPE, RPC_URL_MAINNET } from './config'

export const testGasEstimateSingle = async (
  client: PublicClient,
  router: RouterAPIClient,
  tokenIn: Address,
  tokenOut: Address,
  amount: bigint,
  account: Address,
  isProd: boolean,
  chainId: number,
  maxSlippage = 0.001,
  liquidityProviders: LiquidityProviders = [],
): Promise<[boolean, string]> => {
  const queryStart = performance.now()

  const [swapQueryError, swapQuery] = await safeTimeoutPromise(
    router.route.swap.v1.get({
      query: {
        tokenIn,
        tokenOut,
        amount,
        to: account,
        maxSlippage,
        liquidityProviders,
      },
    }),
    10000,
  )

  if (swapQueryError) {
    const res = '[gas-checker]: Swap request timed out'
    logger.warning(res, {
      tokenIn,
      tokenOut,
      amount,
      account,
    })
    return [false, res]
  }

  const queryTime = performance.now() - queryStart
  if (!swapQuery.data) {
    const res = 'Swap request failed'
    logger.warning(res, {
      tokenIn,
      tokenOut,
      amount,
      account,
    })
    return [false, res]
  }
  const tradeData = swapQuery.data

  if (tradeData.status === RouteStatus.NoWay) {
    const res = `🚫 No way ${client.chain?.id} ${amount} ${tokenIn} -> ${tokenOut}`
    logger.info(res)
    return [false, res]
  }

  if (!tradeData.hasExecutionArgs) {
    logger.error('Unexpected no execution args', tradeData)
    return [false, `Unexpected no execution args ${tradeData}`]
  }

  const [err, stateOverrides] = await getUnlimitedBalanceStateOverrides(
    SIMULATION_FROM,
    tradeData.routerAddr,
    tokenIn,
    chainId,
    getDebugClient(
      chainId,
      chainId === ChainId.HYPER_EVM ? RPC_URL_HYPE : RPC_URL_MAINNET,
    ),
  )
  if (err) {
    logger.error('Failed to get state overrides', err)
    return [false, `Failed to get state overrides: ${err}`]
  }

  const simulationStart = performance.now()

  const simulateWithTimeout = async () => {
    const [error, result] = await safeTimeoutPromise(
      client.simulate({
        blockNumber: tradeData.blockNumber
          ? BigInt(tradeData.blockNumber)
          : undefined,
        blocks: [
          {
            calls: [
              {
                from: account,
                to: tradeData.routerAddr,
                data: tradeData.routerArgs.txdata as Hex,
              },
            ],
            stateOverrides,
          },
        ],
      }),
      8000,
    )
    if (error) {
      throw error
    }
    return result
  }

  const retryOptions: RetryConfigParams = { times: 3, delay: 1000 }
  const [retryError, simulationResult] = await safeReliableTry(
    simulateWithTimeout,
    retryOptions,
  )

  if (retryError) {
    const res = '[gas-checker]: Simulation Tx timed out after retries'
    logger.warning(res, {
      retryError,
      tradeData,
    })
    return [false, res]
  }
  const simulationTime = performance.now() - simulationStart
  const out = simulationResult[0].calls[0]

  if (out.error) {
    const desc = `Skip: Trade failed, skipping check`
    logger.info(desc)
    return [true, desc]
  }
  const gasUsed = Number(simulationResult[0].calls[0].gasUsed)
  const gasEstimated = tradeData.gasSpent
  logger.info(
    `Query: ${queryTime.toFixed(2)}ms, Simulation: ${simulationTime.toFixed(2)}ms`,
  )

  if (gasUsed > gasEstimated) {
    const desc = `👎 Failed for undervalued gas-estimate: ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} gasUsed ${gasUsed} < gasEstimated ${gasEstimated}`
    logger.error(desc, 'GAS UNDERSTIMATION ERROR', tradeData)
    return [false, desc]
  }

  const desc = `✅ Success: gasUsed ${gasUsed} >= gasEstimated ${gasEstimated}`
  logger.info(desc)
  return [true, desc]
}
