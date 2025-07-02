import type {
  ChainLiquidityProviders,
  CompetitorOutcomes,
  MultiRouteOB,
  Type,
} from '@oogabooga/graph'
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
  liquidityProviders: ChainLiquidityProviders[] | undefined
  obFlow: number | undefined
  poolBlacklist: Address[] | undefined
  isProd: boolean
  enableCompetitorFee: boolean
}
