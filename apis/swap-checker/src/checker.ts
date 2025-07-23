import { getUnlimitedBalanceStateOverrides, safeTry } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { LiquidityProviders } from '@oogabooga/graph'
import { OBRouterAbi } from '@oogabooga/graph/abi'
import {
  type Address,
  decodeErrorResult,
  erc20Abi,
  formatUnits,
  type Hex,
  hexToBigInt,
  type PublicClient,
  parseAbiItem,
  zeroAddress,
} from 'viem'
import type {
  ExtractorAPIClient,
  PublicAPIClient,
  RouterAPIClient,
  SupportedChainId,
} from './config'
import {
  extractorInsightsQuery,
  internalRouterSwapQuery,
  publicRouterSwapQuery,
} from './swap-query'
import { extractCallAndDecodeError } from './utils'

export const testSwapSingle = async (
  client: PublicClient,
  router: RouterAPIClient,
  publicRouter: PublicAPIClient,
  extractor: ExtractorAPIClient,
  isPublicRouter: boolean,
  tokenIn: Address,
  tokenOut: Address,
  amount: bigint,
  account: Address,
  isProd: boolean,
  chainId: `${SupportedChainId}`,
  maxSlippage = 0.001,
  liquidityProviders: LiquidityProviders = [],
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

  const stateOverride = getUnlimitedBalanceStateOverrides(
    account,
    tokenIn,
    tradeData.routerAddr,
  )

  const simulationStart = performance.now()

  const [tokenInfoErr, tokenInfoResult] = await safeTry(
    client.multicall({
      allowFailure: false,
      contracts: [
        {
          address:
            tokenIn === zeroAddress
              ? '0x6969696969696969696969696969696969696969'
              : tokenIn,
          abi: erc20Abi,
          functionName: 'symbol',
        },
        {
          address:
            tokenIn === zeroAddress
              ? '0x6969696969696969696969696969696969696969'
              : tokenIn,
          abi: erc20Abi,
          functionName: 'decimals',
        },
        {
          address:
            tokenOut === zeroAddress
              ? '0x6969696969696969696969696969696969696969'
              : tokenOut,
          abi: erc20Abi,
          functionName: 'symbol',
        },
        {
          address:
            tokenOut === zeroAddress
              ? '0x6969696969696969696969696969696969696969'
              : tokenOut,
          abi: erc20Abi,
          functionName: 'decimals',
        },
      ],
    }),
  )
  if (tokenInfoErr) {
    const res = `[swap-checker]: Token info fetch failure ${isProd ? 'PROD' : 'DEV'}`
    logger.warning(res, {
      tokenInfoErr,
      tradeData,
    })
    return [false, res]
  }

  const [callError, callResult] = await safeTry(
    client.call({
      account: account,
      to: tradeData.routerAddr,
      value: BigInt(tradeData.routerArgs.value ?? 0),
      data: tradeData.routerArgs.txdata as Hex,
      stateOverride,
      blockNumber: tradeData.blockNumber
        ? BigInt(tradeData.blockNumber)
        : undefined,
    }),
  )

  const simulationTime = performance.now() - simulationStart
  logger.info(
    `Query: ${queryTime.toFixed(2)}ms, Simulation: ${simulationTime.toFixed(2)}ms`,
  )
  const [tokenInSymbol, tokenInDecimals, tokenOutSymbol, tokenOutDecimals] =
    tokenInfoResult
  const tokenInSymbolFormatted =
    tokenIn === zeroAddress ? 'BERA' : tokenInSymbol
  const tokenOutSymbolFormatted =
    tokenOut === zeroAddress ? 'BERA' : tokenOutSymbol

  if (callError) {
    const routedPools = tradeData.route.map((r) => r.poolAddress)
    const [insightsErr, insights] = await extractorInsightsQuery(
      extractor,
      routedPools,
      tradeData.liquidityProviders,
    )

    if (insightsErr) return [false, insightsErr]
    const tradeDetailMsg = `${client.chain?.id} ${formatUnits(amount, tokenInDecimals)} ${tokenInSymbolFormatted} ${tokenOutSymbolFormatted} ${tradeData.liquidityProviders.join(',')}`

    const callCode = await extractCallAndDecodeError(callError)
    if (!callCode) {
      const res = `[swap-checker]: Simulation failure unable to determine error ${isProd ? 'PROD' : 'DEV'} ${tradeDetailMsg}`
      logger.warning(res, {
        callError,
        tradeData,
        insights,
      })
      return [false, res]
    }

    try {
      const res = decodeErrorResult({
        data: callCode.data as Hex,
        abi: [...OBRouterAbi, parseAbiItem('error InsufficientAllowance()')],
      })
      if (res.errorName === 'SlippageExceeded') {
        const desc = `🚫 ${isProd ? 'PROD' : 'DEV'} ${client.chain?.id} Slippage Failure ${tokenInSymbolFormatted} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbolFormatted} ${(((Number(tradeData.routerArgs.swapTokenInfo.outputQuote) - Number(res.args[0])) * 100) / Number(tradeData.routerArgs.swapTokenInfo.outputQuote)).toFixed(5)}% Expected: ${formatUnits(res.args[1], tokenOutDecimals)} Actual: ${formatUnits(res.args[0], tokenOutDecimals)}, Liquidity Sources: ${tradeData.liquidityProviders.join(', ')}`
        logger.info(desc, [{ tradeData, insights }])
        return [false, desc]
      }

      const desc = `👎 Simulation failure unexpected: ${isProd ? 'PROD' : 'DEV'} ${res.errorName} ${tradeDetailMsg}`
      logger.error(desc, undefined, { callError, tradeData, insights })
      return [false, desc]
    } catch (_e) {
      const desc = `[swap-checker]: Simulation failure unexpected ${isProd ? 'PROD' : 'DEV'} ${callCode?.name ?? 'unknown failure'} ${callCode?.code} `
      logger.error(desc, undefined, {
        callError,
        tradeData,
        insights,
      })
      return [false, desc]
    }
  }

  const desc = `✅ [${isProd ? 'PROD' : 'DEV'}] ${chainId} Success: ${tokenInSymbolFormatted} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbolFormatted} ${formatUnits(hexToBigInt(callResult.data ?? '0x0'), tokenOutDecimals)} ${liquidityProviders?.length ? liquidityProviders.join(', ') : `All liquidity providers ${tradeData.liquidityProviders.join(',')}`}`
  logger.info(desc)
  return [true, desc]
}
