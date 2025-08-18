import {
  getDebugClient,
  getUnlimitedBalanceStateOverrides,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { ChainId, type LiquidityProviders } from '@oogabooga/graph'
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
import { RPC_URL_HYPE, RPC_URL_MAINNET } from './config'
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

  const chainIdNumber = Number(chainId) as ChainId

  const stateOverride = await getUnlimitedBalanceStateOverrides(
    account,
    tradeData.routerAddr,
    tokenIn,
    chainIdNumber,
    getDebugClient(
      chainIdNumber,
      chainIdNumber === ChainId.HYPER_EVM ? RPC_URL_HYPE : RPC_URL_MAINNET,
    ),
  )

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
      account,
      to: tradeData.routerAddr,
      data: tradeData.routerArgs.txdata as Hex,
      value: BigInt(tradeData.routerArgs.value ?? 0),
      stateOverride,
      blockNumber: tradeData.blockNumber
        ? BigInt(tradeData.blockNumber)
        : undefined,
    }),
    // client.simulateContract({
    //   account,
    //   address: tradeData.routerAddr,
    //   value: BigInt(tradeData.routerArgs.value ?? 0),
    //   abi: OBRouterAbi,
    //   functionName: 'swap',
    //   args: [
    //     {
    //       inputAmount: BigInt(tradeData.routerArgs.swapTokenInfo.inputAmount),
    //       inputToken: tradeData.routerArgs.swapTokenInfo.inputToken,
    //       outputToken: tradeData.routerArgs.swapTokenInfo.outputToken,
    //       outputMin: BigInt(tradeData.routerArgs.swapTokenInfo.outputMin),
    //       outputReceiver: tradeData.routerArgs.swapTokenInfo.outputReceiver,
    //       outputQuote: maxUint128,
    //     },
    //     tradeData.routerArgs.pathDefinition as Hex,
    //     tradeData.routerArgs.executor,
    //     tradeData.routerArgs.referralCode,
    //   ],
    //   stateOverride,
    //   blockNumber: tradeData.blockNumber
    //     ? BigInt(tradeData.blockNumber)
    //     : undefined,
    // }),
  )

  const [tokenInSymbol, tokenInDecimals, tokenOutSymbol, tokenOutDecimals] =
    tokenInfoResult
  const tokenInSymbolFormatted =
    tokenIn === zeroAddress ? 'NATIVE' : tokenInSymbol
  const tokenOutSymbolFormatted =
    tokenOut === zeroAddress ? 'NATIVE' : tokenOutSymbol

  if (callError) {
    const routedPools = tradeData.route.map((r) => r.poolAddress)
    const [insightsErr, insights] = await extractorInsightsQuery(
      extractor,
      routedPools,
      tradeData.liquidityProviders,
    )

    if (insightsErr) return [false, insightsErr]
    const tradeDetailMsg = `${client.chain?.id} ${formatUnits(amount, tokenInDecimals)} ${tokenInSymbolFormatted} ${tokenOutSymbolFormatted} ${tradeData.liquidityProviders.join(',')}`

    const callCode = await extractCallAndDecodeError(
      // // biome-ignore lint/suspicious/noExplicitAny: specific quick fix here
      // (callError as any).cause.raw,
      callError,
    )
    if (!callCode) {
      const res = `🚫 Simulation failure unable to determine error ${isProd ? 'PROD' : 'DEV'} ${tradeDetailMsg}`
      logger.info(res, {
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
      logger.info(desc, { callError, tradeData, insights })
      return [false, desc]
    } catch (_e) {
      const desc = `🚫: Simulation failure unexpected ${isProd ? 'PROD' : 'DEV'} ${callCode?.name ?? 'unknown failure'} ${callCode?.code} ${tradeDetailMsg}`
      logger.info(desc, {
        callError,
        tradeData,
        insights,
      })
      return [false, desc]
    }
  }

  const desc = `✅ [${isProd ? 'PROD' : 'DEV'}] ${chainId} Success: ${tokenInSymbolFormatted} ${formatUnits(amount, tokenInDecimals)} ${tokenOutSymbolFormatted} actual: ${formatUnits(hexToBigInt(callResult.data ?? '0x0'), tokenOutDecimals)}, expected: ${formatUnits(BigInt(tradeData.assumedAmountOut), tokenOutDecimals)}, liquidity sources: ${liquidityProviders?.length ? liquidityProviders.join(', ') : `All liquidity providers ${tradeData.liquidityProviders.join(',')}`}`
  logger.info(desc)
  return [true, desc]
}
