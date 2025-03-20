import type { Worker } from 'node:worker_threads'
import type {
  CompetitorOutcomes,
  LiquidityProviders,
  MultiRouteOB,
  Type,
} from '@oogabooga/graph'

export type OBRouteResult = {
  route: Omit<MultiRouteOB, 'legs'> & { legs: string }
  bestCompetitorAmountOut: bigint
  competitors: CompetitorOutcomes
}

export type WorkerResult =
  | {
      result: null
      error: string
      resultId: number
    }
  | {
      result: OBRouteResult
      error: null
      resultId: number
    }

export type Task<T = unknown> = {
  id: number
  data: T
}

export type PendingTask = {
  resolve: (result: OBRouteResult | null) => void
}

export interface WorkerWithState extends Worker {
  isBusy: boolean
}

export type WorkerMessage<T = unknown> = {
  resultId: number
  result: T
}

export type WorkerTaskParams = {
  poolIds: string[]
  deserializedPools: Buffer
  chainId: number
  tokenIn: Type
  amountIn: bigint
  tokenOut: Type
  gasPrice: number
  liquidityProviders: LiquidityProviders[] | undefined
  obFlow: number | undefined
}

export type WorkerPayload = {
  id: number
  testMode: boolean
  payload: WorkerTaskParams
}
