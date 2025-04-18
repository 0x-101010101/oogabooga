export type MarketState = {
  totalPt: bigint
  totalSy: bigint
  /// immutable variables ///
  scalarRoot: bigint
  expiry: bigint
  /// fee data ///
  lnFeeRateRoot: bigint
  reserveFeePercent: number // base 100
  /// last trade data ///
  lastLnImpliedRate: bigint
}

export type ApproxState = {
  stage: 'INITIAL' | 'RANGE_SEARCHING' | 'RESULT_FINDING'
  maxIteration: number
  eps: number
  startingGuess: bigint
  curGuess: bigint
  ranges: [bigint, bigint]
  hardBounds: [bigint, bigint]
}

export type ApproxParams = {
  guessMin: bigint
  guessMax: bigint
  eps: bigint
}

export type MarketPreCompute = {
  rateAnchor: bigint
  rateScalar: bigint
  totalAsset: bigint
  feeRate: bigint
}
