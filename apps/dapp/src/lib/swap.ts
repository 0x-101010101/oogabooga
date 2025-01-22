import type { TradeDataResult } from '@/api/ob-api/types'
import { CONFIG } from '@/config/env'
import { ObRouterAbi } from '@/lib/abi/ob-router-abi'
import { TRADING_LEDGER_ABI } from '@/lib/abi/trading-ledger-abi'
import { type Hex, encodeFunctionData } from 'viem'

export const mapData = (rawData: TradeDataResult | undefined) => {
  if (!rawData || rawData.status === 'NoWay') {
    return
  }

  if (rawData.hasExecutionArgs) {
    return {
      ...rawData,
      assumedAmountOut: BigInt(rawData.assumedAmountOut),
      amountOutFee: BigInt(rawData.amountOutFee),
      routerArgs: {
        ...rawData.routerArgs,
        swapTokenInfo: {
          ...rawData.routerArgs.swapTokenInfo,
          inputAmount: BigInt(rawData.routerArgs.swapTokenInfo.inputAmount),
          outputQuote: BigInt(rawData.routerArgs.swapTokenInfo.outputQuote),
          outputMin: BigInt(rawData.routerArgs.swapTokenInfo.outputMin),
        },
        value: rawData.routerArgs.value
          ? BigInt(rawData.routerArgs.value)
          : undefined,
        pathDefinition: rawData.routerArgs.pathDefinition as Hex,
        txdata: rawData.routerArgs.txdata as Hex,
      },
      route: rawData.route.map((r) => ({
        ...r,
        assumedAmountIn: BigInt(r.assumedAmountIn),
        assumedAmountOut: BigInt(r.assumedAmountOut),
      })),
      competitors: rawData.competitors.map((c) => ({
        ...c,
        amountOut: BigInt(c.amountOut),
      })),
    }
  }

  return {
    ...rawData,
    assumedAmountOut: BigInt(rawData.assumedAmountOut),
    amountOutFee: BigInt(rawData.amountOutFee),
    route: rawData.route.map((r) => ({
      ...r,
      assumedAmountIn: BigInt(r.assumedAmountIn),
      assumedAmountOut: BigInt(r.assumedAmountOut),
    })),
    competitors: rawData.competitors.map((c) => ({
      ...c,
      amountOut: BigInt(c.amountOut),
    })),
  }
}

export type FormattedTradeData = ReturnType<typeof mapData>
export type FormattedTradeDataWithExecutionArgs = Extract<
  FormattedTradeData,
  { hasExecutionArgs: true }
>

export const getTxnArgsWithMinOutput = (
  tradeData: FormattedTradeDataWithExecutionArgs,
) => {
  return [
    {
      ...tradeData.routerArgs.swapTokenInfo,
      outputMin: 1n,
    },
    tradeData.routerArgs.pathDefinition as Hex,
    tradeData.routerArgs.executor,
    tradeData.routerArgs.referralCode,
  ] as const
}

export const getTxnDataWithMinMinOutput = (
  tradeData: FormattedTradeDataWithExecutionArgs,
  isTradingCompetition?: boolean,
) => {
  if (isTradingCompetition) {
    return {
      to: isTradingCompetition
        ? CONFIG.TRADING_LEDGER_CONTRACT
        : tradeData.routerAddr,
      value: 0n,
      data: encodeFunctionData({
        abi: TRADING_LEDGER_ABI,
        functionName: 'swap',
        args: getTxnArgsWithMinOutput(tradeData),
      }),
    }
  } else {
    return {
      to: tradeData.routerAddr,
      value: tradeData.routerArgs.value ?? 0n,
      data: encodeFunctionData({
        abi: ObRouterAbi,
        functionName: 'swap',
        args: getTxnArgsWithMinOutput(tradeData),
      }),
    }
  }
}
