import { ChainId } from '@oogabooga/graph/chain'

export const FEE_HISTORY_BLOCKS = 200
export const DEFAULT_PRIORITY_FEE = 0.001
export const PRIORITY_FEE_BOUNDARY = 200 // %

export const DEFAULT_PERCENTILES = [1, 25, 50, 90]

export const FEE_HISTORY_DEFAULTS = {
  [ChainId.BERACHAIN]: {
    feeHistoryOptions: {
      percentile: DEFAULT_PERCENTILES,
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.HYPER_EVM]: {
    feeHistoryOptions: {
      percentile: DEFAULT_PERCENTILES,
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.BOTANIX]: {
    feeHistoryOptions: {
      percentile: DEFAULT_PERCENTILES,
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.MONAD]: {
    feeHistoryOptions: {
      percentile: DEFAULT_PERCENTILES,
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    feeHistoryOptions: {
      percentile: DEFAULT_PERCENTILES,
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
} as const satisfies Record<
  ChainId,
  {
    feeHistoryOptions: {
      percentile: number[]
      blocksCount: number
      minPriority: number
    }
  }
>
