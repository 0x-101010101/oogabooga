import { berachainMainnet, berachainTestnetcArtio } from '@oogabooga/core'
import { berachainTestnet, berachainTestnetbArtio } from 'viem/chains'
import type { Config } from '../types/eip1559'

export const ChainId = {
  BERACHAIN_ARTIO: 80085,
  BERACHAIN_BARTIO: 80084,
  BERACHAIN_CARTIO: 80000,
  BERACHAIN: 80094,
} as const
export type ChainId = (typeof ChainId)[keyof typeof ChainId]

export const FEE_HISTORY_BLOCKS = 200
export const FEE_HISTORY_PERCENTILE = [1, 20, 40]

export const DEFAULT_BASE_FEE = 20
export const DEFAULT_PRIORITY_FEE = 0.001
export const PRIORITY_FEE_INCREASE_BOUNDARY = 200 // %

export const FALLBACK_ESTIMATE = {
  baseFee: DEFAULT_BASE_FEE,
  maxPriorityFeePerGas: DEFAULT_PRIORITY_FEE,
  maxFeePerGas: DEFAULT_PRIORITY_FEE + DEFAULT_BASE_FEE,
}

export const DEAFULT_PERCENTILES: { [chain in ChainId]: number[] } = {
  [ChainId.BERACHAIN_ARTIO]: [1, 25, 50, 90],
  [ChainId.BERACHAIN_BARTIO]: [1, 25, 55, 90],
  [ChainId.BERACHAIN_CARTIO]: [1, 25, 50, 90],
  [ChainId.BERACHAIN]: [1, 25, 50, 90],
}

export enum GAS_FEE_TIERS {
  SLOW = 'slow',
  STANDARD = 'standard',
  FAST = 'fast',
  RAPID = 'rapid',
}

export const FEE_HISTORY_DEFAULTS: { [chain in ChainId]: Config } = {
  [ChainId.BERACHAIN_ARTIO]: {
    chainId: ChainId.BERACHAIN_ARTIO,
    feeHistoryOptions: {
      percentile: DEAFULT_PERCENTILES[ChainId.BERACHAIN_ARTIO],
      blocksCount: FEE_HISTORY_BLOCKS,
      minPriority: DEFAULT_PRIORITY_FEE,
    },
  },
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

export const PUBLIC_NODES: { [chain in ChainId]: string } = {
  [ChainId.BERACHAIN_ARTIO]: berachainTestnet.rpcUrls.default.http[0],
  [ChainId.BERACHAIN_BARTIO]: berachainTestnetbArtio.rpcUrls.default.http[0],
  [ChainId.BERACHAIN_CARTIO]: berachainTestnetcArtio.rpcUrls.default.http[0],
  [ChainId.BERACHAIN]: berachainMainnet.rpcUrls.default.http[0],
}
export const getDefaultChainOps = (chainId: ChainId) => ({
  ...FEE_HISTORY_DEFAULTS[chainId],
})
