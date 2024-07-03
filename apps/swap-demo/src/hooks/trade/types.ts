import type { routeProcessor2Abi } from 'sushi/abi'
import type { ChainId } from 'sushi/chain'
import type { Amount, Price, Type } from 'sushi/currency'
import type { Percent } from 'sushi/math'
import type { RouterLiquiditySource } from 'sushi/router'
import type { Address, WriteContractParameters } from 'viem'
import type z from 'zod'

import type { legValidator, tradeValidator01 } from './validator01'

export interface UseTradeParams {
  chainId: ChainId
  fromToken: Type | undefined
  toToken: Type | undefined
  amount: Amount<Type> | undefined
  gasPrice?: bigint | null | undefined
  slippagePercentage: string
  recipient: Address | undefined
  source?: RouterLiquiditySource
  enabled: boolean
  carbonOffset: boolean
  onError?(e: Error): void
  tokenTax?: Percent | false | undefined
}

export type UseTradeReturnWriteArgs =
  | WriteContractParameters<
      typeof routeProcessor2Abi,
      'transferValueAndprocessRoute'
    >['args']
  | WriteContractParameters<typeof routeProcessor2Abi, 'processRoute'>['args']
  | undefined

export interface UseTradeReturn {
  swapPrice: Price<Type, Type> | undefined
  priceImpact: Percent | undefined
  amountIn: Amount<Type> | undefined
  amountOut: Amount<Type> | undefined
  minAmountOut: Amount<Type> | undefined
  gasSpent: string | undefined
  gasSpentUsd: string | undefined
  functionName: 'processRoute' | 'transferValueAndprocessRoute'
  writeArgs: UseTradeReturnWriteArgs
  route: TradeType['route']
  value?: bigint | undefined
  tokenTax: Percent | false | undefined
}

export type UseTradeQuerySelect = (data: TradeType) => UseTradeReturn
export type TradeType = z.infer<typeof tradeValidator01>
export type TradeLegType = z.infer<typeof legValidator>
