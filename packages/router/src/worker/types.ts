import type { RouterConfig } from '@oogabooga/graph/config'
import type { Type } from '@oogabooga/graph/currency'
import type {
  ChainLiquidityProviders,
  CompetitorOutcomes,
  MultiRouteOB,
} from '@oogabooga/graph/router'
import type { Address } from 'viem'

export type OBRouteResult = {
  route: Omit<MultiRouteOB, 'legs'> & { legs: string }
  bestCompetitorAmountOut: bigint
  competitors: CompetitorOutcomes
}

export type WorkerTaskParams = {
  deserializedPools: Uint8Array
  chainId: number
  tokenIn: Type
  amountIn: bigint
  tokenOut: Type
  gasPrice: number
  routerConfig: RouterConfig
  liquidityProviders?: ChainLiquidityProviders[] | undefined
  obFlow?: number | undefined
  poolBlacklist?: Address[] | undefined
}
