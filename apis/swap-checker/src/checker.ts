import { getUnlimitedBalanceStateOverrides } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import { RouteStatus } from '@oogabooga/graph/tines'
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
import type { RouterAPIClient, SupportedChainId } from './config'

export const testSwapSingle = async (
  client: PublicClient,
  router: RouterAPIClient,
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
    const res = `🚫 [${isProd ? 'PROD' : 'DEV'}] ${chainId} No way ${client.chain?.id} ${amount} ${tokenIn} -> ${tokenOut}`
    logger.info(res)
    return [false, res]
  }

  if (!tradeData.hasExecutionArgs) {
    logger.error('Unexpected no execution args', tradeData)
    return [false, `Unexpected no execution args ${tradeData}`]
  }

  const stateOverrides = getUnlimitedBalanceStateOverrides(
    account,
    tokenIn,
    tradeData.routerAddr,
  )

  const simulationStart = performance.now()
  const result = await client.simulate({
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
    try {
      const res = decodeErrorResult({
        data: out.data,
        abi: [...OBRouterAbi, parseAbiItem('error InsufficientAllowance()')],
      })
      if (res.errorName === 'SlippageExceeded') {
        const desc = `🚫 ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} Slippage Failure ${tokenInSymbol} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbol} ${(((Number(tradeData.routerArgs.swapTokenInfo.outputQuote) - Number(res.args[0])) * 100) / Number(tradeData.routerArgs.swapTokenInfo.outputQuote)).toFixed(5)}% Expected: ${formatUnits(res.args[1], tokenOutDecimals)} Actual: ${formatUnits(res.args[0], tokenOutDecimals)}, Liquidity Sources: ${new Set(tradeData.route.map((x) => x.liquidityProvider)).values().toArray().join(',')}`
        logger.info(desc)
        return [false, desc]
      }
      const desc = `👎 Failed for unexpected: ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} ${formatUnits(amount, tokenInDecimals)} ${tokenInSymbol} ${tokenOutSymbol} ${res.errorName} ${new Set(tradeData.route.map((x) => x.liquidityProvider)).values().toArray().join(',')}`
      logger.error(desc, res, tradeData)
      return [false, desc]
    } catch (e) {
      const desc = `👎 Failed for unexpected: ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} ${formatUnits(amount, tokenInDecimals)} ${tokenInSymbol} ${tokenOutSymbol} ${e} ${new Set(tradeData.route.map((x) => x.liquidityProvider)).values().toArray().join(',')}`
      logger.error(desc, { e, data: tradeData })
      return [false, desc]
    }
  }

  const desc = `✅ [${isProd ? 'PROD' : 'DEV'}] ${chainId} Success: ${tokenInSymbol} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbol} ${formatUnits(hexToBigInt(result[0].calls[0].data), tokenOutDecimals)} ${liquidityProviders?.length ? liquidityProviders.join(', ') : `All liquidity providers ${new Set(tradeData.route.map((x) => x.liquidityProvider)).values().toArray().join(',')}`}`
  logger.info(desc)
  return [true, desc]
}
