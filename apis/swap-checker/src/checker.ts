import {
  getUnlimitedBalanceStateOverrides,
  safeReliableTry,
  safeTimeoutPromise,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import {
  type Address,
  type Hex,
  type PublicClient,
  decodeErrorResult,
  erc20Abi,
  formatUnits,
  hexToBigInt,
  parseAbiItem,
} from 'viem'
import type {
  PublicAPIClient,
  RouterAPIClient,
  SupportedChainId,
} from './config'
import { internalRouterSwapQuery, publicRouterSwapQuery } from './swap-query'

export const testSwapSingle = async (
  client: PublicClient,
  router: RouterAPIClient,
  publicRouter: PublicAPIClient,
  isPublicRouter: boolean,
  tokenIn: Address,
  tokenOut: Address,
  amount: bigint,
  account: Address,
  isProd: boolean,
  chainId: `${SupportedChainId}`,
  maxSlippage = 0.001,
  liquidityProviders: LiquidityProviders[] = [],
): Promise<[boolean, string]> => {
  const queryStart = performance.now()

  const [swapQueryError, tradeData] = isPublicRouter
    ? await publicRouterSwapQuery(publicRouter, {
        tokenIn,
        tokenOut,
        amount,
        to: account,
        maxSlippage,
        liquidityProviders,
        isProd,
        chainId,
      })
    : await internalRouterSwapQuery(router, {
        tokenIn,
        tokenOut,
        amount,
        to: account,
        maxSlippage,
        liquidityProviders,
        isProd,
        chainId,
      })

  if (swapQueryError || !tradeData) {
    return [false, swapQueryError]
  }

  const queryTime = performance.now() - queryStart

  const stateOverrides = getUnlimitedBalanceStateOverrides(
    account,
    tokenIn,
    tradeData.routerAddr,
  )

  const [firstCallError, firstCallResult] = await safeTry(
    client.call({
      account,
      to: tradeData.routerAddr,
      value: BigInt(tradeData.routerArgs.value ?? 0),
      data: tradeData.routerArgs.txdata as Hex,
      stateOverride: stateOverrides,
    }),
  )

  const simulationStart = performance.now()

  const simulateWithTimeout = async () => {
    const [error, result] = await safeTimeoutPromise(
      client.simulateBlocks({
        blockNumber: tradeData.blockNumber
          ? BigInt(tradeData.blockNumber)
          : undefined,
        blocks: [
          {
            calls: [
              {
                from: account,
                to: tradeData.routerAddr,
                value: BigInt(tradeData.routerArgs.value ?? 0),
                data: tradeData.routerArgs.txdata as Hex,
              },
              {
                from: account,
                to: tokenIn,
                abi: erc20Abi,
                functionName: 'symbol',
              },
              {
                from: account,
                to: tokenIn,
                abi: erc20Abi,
                functionName: 'decimals',
              },
              {
                from: account,
                to: tokenOut,
                abi: erc20Abi,
                functionName: 'symbol',
              },
              {
                from: account,
                to: tokenOut,
                abi: erc20Abi,
                functionName: 'decimals',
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

  const [retryError, simulationResult] = await safeReliableTry(
    simulateWithTimeout,
    { times: 3, delay: 1000 },
  )

  if (retryError) {
    const res = `[swap-checker]: Simulation failure after retries ${isProd ? 'PROD' : 'DEV'}`
    logger.warning(res, {
      retryError,
      tradeData,
    })
    return [false, res]
  }

  const simulationTime = performance.now() - simulationStart
  const out = simulationResult[0].calls[0]
  logger.info(
    `Gas: ${out.gasUsed}, Query: ${queryTime.toFixed(2)}ms, Simulation: ${simulationTime.toFixed(2)}ms`,
  )
  const tokenInSymbol = simulationResult[0].calls[1].result
  const tokenInDecimals = Number(simulationResult[0].calls[2].result)
  const tokenOutSymbol = simulationResult[0].calls[3].result
  const tokenOutDecimals = Number(simulationResult[0].calls[4].result)

  if (firstCallError || (!firstCallResult.data && out.status === 'failure')) {
    try {
      const res = decodeErrorResult({
        data: out.data,
        abi: [...OBRouterAbi, parseAbiItem('error InsufficientAllowance()')],
      })
      if (res.errorName === 'SlippageExceeded') {
        const desc = `🚫 ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} Slippage Failure ${tokenInSymbol} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbol} ${(((Number(tradeData.routerArgs.swapTokenInfo.outputQuote) - Number(res.args[0])) * 100) / Number(tradeData.routerArgs.swapTokenInfo.outputQuote)).toFixed(5)}% Expected: ${formatUnits(res.args[1], tokenOutDecimals)} Actual: ${formatUnits(res.args[0], tokenOutDecimals)}, Liquidity Sources: ${tradeData.liquidityProviders.join(', ')}`
        logger.info(desc, tradeData)
        return [false, desc]
      }
      const desc = `👎 Failed for unexpected: ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} ${formatUnits(amount, tokenInDecimals)} ${tokenInSymbol} ${tokenOutSymbol} ${res.errorName} ${tradeData.liquidityProviders.join(',')}`
      logger.error(desc, { res, tradeData })
      return [false, desc]
    } catch (e) {
      const desc = `👎 Failed for unexpected: ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} ${formatUnits(amount, tokenInDecimals)} ${tokenInSymbol} ${tokenOutSymbol} ${e} ${tradeData.liquidityProviders.join(',')}`
      logger.error(desc, { e, data: tradeData })
      return [false, desc]
    }
  }

  const desc = `✅ [${isProd ? 'PROD' : 'DEV'}] ${chainId} Success: ${tokenInSymbol} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbol} ${formatUnits(hexToBigInt(simulationResult[0].calls[0].data), tokenOutDecimals)} ${liquidityProviders?.length ? liquidityProviders.join(', ') : `All liquidity providers ${tradeData.liquidityProviders.join(',')}`}`
  logger.info(desc)
  return [true, desc]
}
