import { getUnlimitedBalanceStateOverrides } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from 'sushi'
import { OBRouterAbi } from 'sushi/abi'
import { RouteStatus } from 'sushi/tines'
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
import type { RouterAPIClient, TradeToken } from './config'

export const testSwapSingle = async (
  client: PublicClient,
  router: RouterAPIClient,
  tokenIn: Address,
  tokenOut: Address,
  amount: bigint,
  account: Address,
  isProd: boolean,
  maxSlippage = 0.001,
  liquidityProviders?: LiquidityProviders[] | undefined,
): Promise<boolean> => {
  const queryStart = performance.now()

  const swapQuery = await router.route.swap.v1.get({
    query: {
      tokenIn,
      tokenOut,
      amount,
      to: account,
      maxSlippage,
      liquidityProviders,
    },
  })

  const queryTime = performance.now() - queryStart
  if (!swapQuery.data) {
    logger.warning('Swap request failed', {
      tokenIn,
      tokenOut,
      amount,
      account,
    })
    return false
  }
  const tradeData = swapQuery.data

  if (tradeData.status === RouteStatus.NoWay) {
    logger.info('🚫 No way')
    return false
  }

  if (!tradeData.hasExecutionArgs) {
    logger.error('Unexecpted no execution args', tradeData)
    return false
  }

  const stateOverrides = getUnlimitedBalanceStateOverrides(
    account,
    tokenIn,
    tradeData.routerAddr,
  )

  const simulationStart = performance.now()
  const result = await client.simulate({
    blocks: [
      {
        calls: [
          {
            from: account,
            to: tradeData.routerAddr,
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
  })
  const simulationTime = performance.now() - simulationStart
  const out = result[0].calls[0]
  logger.info(
    `Gas: ${result[0].calls[0].gasUsed}, Query: ${queryTime.toFixed(2)}ms, Simulation: ${simulationTime.toFixed(2)}ms`,
  )
  const tokenInSymbol = result[0].calls[1].result
  const tokenInDecimals = Number(result[0].calls[2].result)
  const tokenOutSymbol = result[0].calls[3].result
  const tokenOutDecimals = Number(result[0].calls[4].result)

  if (out.status === 'failure') {
    const res = decodeErrorResult({
      data: out.data,
      abi: [...OBRouterAbi, parseAbiItem('error InsufficientAllowance()')],
    })
    if (res.errorName === 'SlippageExceeded') {
      logger.info(
        `🚫 ${isProd ? 'PROD' : 'DEV'} Slippage Failure ${tokenInSymbol} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbol} ${(((Number(tradeData.routerArgs.swapTokenInfo.outputQuote) - Number(res.args[0])) * 100) / Number(tradeData.routerArgs.swapTokenInfo.outputQuote)).toFixed(5)}% Expected: ${formatUnits(res.args[1], tokenOutDecimals)} Actual: ${formatUnits(res.args[0], tokenOutDecimals)}, Liquidity Sources: ${new Set(tradeData.route.map((x) => x.liquidityProvider)).values().toArray().join(',')}`,
      )
      return false
    }
    logger.error(`👎 Failed for unexpected: ${res.errorName}`, res)
    return false
  }

  logger.info(
    `✅ Success: ${tokenInSymbol} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbol} ${formatUnits(hexToBigInt(result[0].calls[0].data), tokenOutDecimals)} ${liquidityProviders?.length ? liquidityProviders.join(', ') : 'All liquidity providers'}`,
  )
  return true
}

export const testSwap = async (
  client: PublicClient,
  router: RouterAPIClient,
  tokenIn: TradeToken,
  tokenOut: TradeToken,
  amount: bigint,
  account: Address,
  isProd: boolean,
  maxSlippage = 0.001,
): Promise<boolean> => {
  logger.info(
    `Testing ${formatUnits(amount, tokenOut.decimals)} ${tokenIn.symbol} => ${tokenOut.symbol}`,
  )
  const queryStart = performance.now()
  const swapQuery = await router.route.swap.v1.get({
    query: {
      amount: BigInt(amount),
      tokenIn: tokenIn.address,
      tokenOut: tokenOut.address,
      to: account,
      maxSlippage,
    },
  })
  const queryTime = performance.now() - queryStart
  if (!swapQuery.data) {
    logger.warning('Swap request failed', {
      tokenIn,
      tokenOut,
      amount,
      account,
    })
    return false
  }
  const tradeData = swapQuery.data

  if (tradeData.status === RouteStatus.NoWay) {
    logger.info('🚫 No way')
    return false
  }

  if (!tradeData.hasExecutionArgs) {
    logger.error('Unexecpted no execution args', tradeData)
    return false
  }

  const stateOverrides = getUnlimitedBalanceStateOverrides(
    account,
    tokenIn.address,
    tradeData.routerAddr,
  )

  const simulationStart = performance.now()
  const result = await client.simulate({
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
  })
  const simulationTime = performance.now() - simulationStart
  const out = result[0].calls[0]
  logger.info(
    `Gas: ${result[0].calls[0].gasUsed}, Query: ${queryTime.toFixed(2)}ms, Simulation: ${simulationTime.toFixed(2)}ms`,
  )
  if (out.status === 'failure') {
    const res = decodeErrorResult({
      data: out.data,
      abi: [...OBRouterAbi, parseAbiItem('error InsufficientAllowance()')],
    })
    if (res.errorName === 'SlippageExceeded') {
      logger.info(
        `🚫 ${isProd ? 'prod' : 'dev'} Failed due to slippage ${(((Number(tradeData.routerArgs.swapTokenInfo.outputQuote) - Number(res.args[0])) * 100) / Number(tradeData.routerArgs.swapTokenInfo.outputQuote)).toFixed(5)}% Expected: ${formatUnits(res.args[1], tokenOut.decimals)} Actual: ${formatUnits(res.args[0], tokenOut.decimals)}, Liquidity Sources: ${new Set(tradeData.route.map((x) => x.liquidityProvider)).values().toArray().join(',')}`,
      )
      return false
    }
    logger.error(`👎 Failed for unexpected: ${res.errorName}`, res)
    return false
  }

  logger.info(
    `✅ Success: ${formatUnits(hexToBigInt(result[0].calls[0].data), tokenOut.decimals)}`,
  )
  return true
}
