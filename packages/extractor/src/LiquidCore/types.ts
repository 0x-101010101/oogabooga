import { ChainId, type ChainLiquidityProviders } from '@oogabooga/graph'
import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'viem'

export const LiquidCoreSupportedChainIds = [ChainId.HYPER_EVM] as const

export type LiquidCoreSupportedChainIds =
  (typeof LiquidCoreSupportedChainIds)[number]

export type LiquidCoreQuote = {
  amountIn: bigint
  amountOut: bigint
}

export type LiquidCorePoolState = {
  address: Address
  token0: RToken
  token1: RToken
  quotes: LiquidCoreQuote[]
}

export interface LiquidCoreFactory {
  poolWhitelist: readonly Address[]
  provider: ChainLiquidityProviders<LiquidCoreSupportedChainIds>
  quoteUpdateInterval: number
  liquidCoreBaseEndpoint: string
}
