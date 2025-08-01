import type {
  ChainLiquidityProviders,
  CompetitorOutcomes,
  MultiRouteOB,
  Type,
} from '@oogabooga/graph'
import type { RouterConfig } from '@oogabooga/graph/config'
import type { Address } from 'viem'

export type OBRouteResult = {
  route: Omit<MultiRouteOB, 'legs'> & { legs: string }
  bestCompetitorAmountOut: bigint
  competitors: CompetitorOutcomes
}

export type WorkerTaskParams = {
  deserializedPools: Uint8Array<ArrayBufferLike>
  chainId: number
  tokenIn: Type
  amountIn: bigint
  tokenOut: Type
  gasPrice: number
  routerConfig: RouterConfig
  liquidityProviders?: ChainLiquidityProviders[] | undefined
  obFlow?: number | undefined
  poolBlacklist?: Address[] | undefined
  enableCompetitorFee: boolean
}
