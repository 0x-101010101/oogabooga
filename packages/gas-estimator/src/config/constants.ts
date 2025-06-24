import {} from 'viem/chains'

export const ChainId = {
  BERACHAIN: 80094,
  HYPER_EVM: 999,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const FEE_HISTORY_BLOCKS = 200
export const DEFAULT_PRIORITY_FEE = 0.001
export const PRIORITY_FEE_BOUNDARY = 200 // %

export const DEAFULT_PERCENTILES: { [chain in ChainId]: number[] } = {
  [ChainId.BERACHAIN]: [1, 25, 50, 90],
  [ChainId.HYPER_EVM]: [1, 25, 50, 90],
}

export const FEE_HISTORY_DEFAULTS = {
  [ChainId.BERACHAIN]: {
    chainId: ChainId.BERACHAIN,
    feeHistoryOptions: {
      percentile: DEAFULT_PERCENTILES[ChainId.BERACHAIN],
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.HYPER_EVM]: {
    chainId: ChainId.BERACHAIN,
    feeHistoryOptions: {
      percentile: DEAFULT_PERCENTILES[ChainId.HYPER_EVM],
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
}

export const getDefaultChainOps = (chainId: number) => ({
  ...FEE_HISTORY_DEFAULTS[chainId as ChainId],
})
