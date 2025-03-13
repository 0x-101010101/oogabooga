import {} from 'viem/chains'

export const ChainId = {
  BERACHAIN_BARTIO: 80084,
  BERACHAIN_CARTIO: 80000,
  BERACHAIN: 80094,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const FEE_HISTORY_BLOCKS = 200
export const DEFAULT_PRIORITY_FEE = 0.001
export const PRIORITY_FEE_BOUNDARY = 200 // %

export const DEAFULT_PERCENTILES: { [chain in ChainId]: number[] } = {
  [ChainId.BERACHAIN_BARTIO]: [1, 25, 55, 90],
  [ChainId.BERACHAIN_CARTIO]: [1, 25, 50, 90],
  [ChainId.BERACHAIN]: [1, 25, 50, 90],
}

export const FEE_HISTORY_DEFAULTS = {
  [ChainId.BERACHAIN_BARTIO]: {
    chainId: ChainId.BERACHAIN_BARTIO,
    feeHistoryOptions: {
      percentile: DEAFULT_PERCENTILES[ChainId.BERACHAIN_BARTIO],
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.BERACHAIN_CARTIO]: {
    chainId: ChainId.BERACHAIN_CARTIO,
    feeHistoryOptions: {
      percentile: DEAFULT_PERCENTILES[ChainId.BERACHAIN_CARTIO],
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
  [ChainId.BERACHAIN]: {
    chainId: ChainId.BERACHAIN,
    feeHistoryOptions: {
      percentile: DEAFULT_PERCENTILES[ChainId.BERACHAIN_BARTIO],
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
}

export const getDefaultChainOps = (chainId: number) => ({
  ...FEE_HISTORY_DEFAULTS[chainId as ChainId],
})
