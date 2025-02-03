export interface IGasFee {
  maxFee: string
  maxPriorityFee: string
}

export interface IGasFeeTracker {
  slow: IGasFee
  average: IGasFee
  fast: IGasFee
}

export type GasFee = IGasFee | bigint | undefined
export type GasFeeTracker = IGasFeeTracker | undefined
