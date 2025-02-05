import { ChainId } from 'sushi'

export const FEE_HISTORY_BLOCKS = 100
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
  [ChainId.BERACHAIN_ARTIO]: [1, 20, 90],
  [ChainId.BERACHAIN_BARTIO]: [1, 20, 90],
  [ChainId.BERACHAIN_CARTIO]: [25, 70, 95],
  [ChainId.BERACHAIN]: [1, 20, 90],
}

export const getDefaultChainOps = (chainId: ChainId) => ({
  blocksCount: FEE_HISTORY_BLOCKS,
  percentile: DEAFULT_PERCENTILES[chainId],
  minPriority: DEFAULT_PRIORITY_FEE,
})
