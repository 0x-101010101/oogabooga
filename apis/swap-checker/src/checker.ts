import { getUnlimitedBalanceStateOverrides } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { OBRouterAbi } from 'sushi/abi'
import { RouteStatus } from 'sushi/tines'
import {
  type Address,
  type Hex,
  decodeErrorResult,
  formatUnits,
  hexToBigInt,
  parseAbiItem,
} from 'viem'
import { type TradeToken, client, routerAPIClient } from './config'

export const testSwap = async (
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
  const swapQuery = await routerAPIClient(isProd).route.swap.v1.get({
    $query: {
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
