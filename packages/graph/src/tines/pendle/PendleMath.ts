import { BigIntMath } from '@oogabooga/core'
import invariant from 'tiny-invariant'
import type {
  ApproxParams,
  ApproxState,
  MarketPreCompute,
  MarketState,
} from './types'

const IMPLIED_RATE_TIME = 365n * 86400n // seconds in a year
const ONE = 10n ** 18n
const MAX_MARKET_PROPORTION = (10n ** 18n * 96n) / 100n
const GUESS_RANGE_TWEAK = (5n * ONE) / 100n

function logProportion(proportion: bigint): bigint {
  return log((proportion * ONE) / (ONE - proportion))
}

export function log(x: bigint): bigint {
  return BigInt(Math.floor(Math.log(Number(x) / 1e18) * 1e18))
}

export function getExchangeRate(
  marketState: MarketState,
  comp: MarketPreCompute,
  netPtToAccount: bigint,
) {
  const numerator = marketState.totalPt - netPtToAccount

  const proportion = (numerator * ONE) / (marketState.totalPt + comp.totalAsset)

  invariant(proportion <= MAX_MARKET_PROPORTION)

  const lnProportion = logProportion(proportion)

  const exchangeRate = (lnProportion * ONE) / comp.rateScalar + comp.rateAnchor

  invariant(exchangeRate >= ONE)

  return exchangeRate
}

export default function getRateScalar(
  marketState: MarketState,
  timeToExpiry: bigint,
): bigint {
  return (marketState.scalarRoot * IMPLIED_RATE_TIME) / timeToExpiry
}
export function calcTrade(
  marketState: MarketState,
  comp: MarketPreCompute,
  pyIndex: bigint,
  netPtToAccount: bigint,
) {
  const preFeeExchangeRate = getExchangeRate(marketState, comp, netPtToAccount)

  const preFeeAssetToAccount = -((netPtToAccount * ONE) / preFeeExchangeRate)
  let fee = comp.feeRate
  if (netPtToAccount > 0) {
    const postFeeExchangeRate = (preFeeExchangeRate * ONE) / comp.feeRate
    invariant(postFeeExchangeRate >= ONE)
    fee = (preFeeAssetToAccount * (ONE - fee)) / ONE
  } else {
    fee = -((preFeeAssetToAccount * (ONE - fee)) / fee)
  }

  const netAssetToReserve = (fee * BigInt(marketState.reserveFeePercent)) / 100n
  const netAssetToAccount = preFeeAssetToAccount - fee

  const netSyToAccount = assetToSy(pyIndex, netAssetToAccount)
  const netSyFee = assetToSy(pyIndex, fee)
  const netSyToReserve = assetToSy(pyIndex, netAssetToReserve)

  return {
    netSyToAccount,
    netSyFee,
    netSyToReserve,
  }
}

function assetToSy(exchangeRate: bigint, assetAmount: bigint) {
  return (assetAmount * ONE) / exchangeRate
}

function syToAsset(exchangeRate: bigint, syAmount: bigint) {
  return (syAmount * exchangeRate) / ONE
}

export function estimateAmount(
  marketState: MarketState,
  currTimestamp: bigint,
  pyIndex: bigint,
  amountIn: bigint,
  direction: boolean,
) {
  const assetToPtRate = getExchangeRateFromImpliedRate(
    marketState.lastLnImpliedRate,
    marketState.expiry - currTimestamp,
  )

  const ptToAssetRate = (ONE * ONE) / assetToPtRate

  if (direction) {
    // SY -> PT
    const exactAssetIn = syToAsset(pyIndex, amountIn)
    return (exactAssetIn * ONE) / ptToAssetRate
  } else {
    // PT -> SY
    const exactAssetIn = (amountIn * ptToAssetRate) / ONE
    return assetToSy(pyIndex, exactAssetIn)
  }
}

export function getExchangeRateFromImpliedRate(
  lnImpliedRate: bigint,
  timeToExpiry: bigint,
): bigint {
  const rt = (lnImpliedRate * timeToExpiry) / IMPLIED_RATE_TIME
  return BigInt(Math.floor(Math.exp(Number(rt) / 1e18) * 1e18))
}

function getRateAnchor(
  totalPt: bigint,
  lastLnImpliedRate: bigint,
  totalAsset: bigint,
  rateScalar: bigint,
  timeToExpiry: bigint,
) {
  const newExchangeRate = getExchangeRateFromImpliedRate(
    lastLnImpliedRate,
    timeToExpiry,
  )
  const proportion = (totalPt * ONE) / (totalPt + totalAsset)
  const lnProportion = logProportion(proportion)
  return newExchangeRate - (lnProportion * ONE) / rateScalar
}

export function getMarketPreCompute(
  marketState: MarketState,
  pyIndex: bigint,
  currTimestamp: bigint,
): MarketPreCompute {
  const timeToExpiry = marketState.expiry - currTimestamp

  const rateScalar = getRateScalar(marketState, timeToExpiry)
  const totalAsset = (marketState.totalSy * pyIndex) / ONE
  const rateAnchor = getRateAnchor(
    marketState.totalPt,
    marketState.lastLnImpliedRate,
    totalAsset,
    rateScalar,
    timeToExpiry,
  )
  const feeRate = getExchangeRateFromImpliedRate(
    marketState.lnFeeRateRoot,
    timeToExpiry,
  )

  return {
    rateAnchor,
    rateScalar,
    totalAsset,
    feeRate,
  }
}

export function calcMaxPtOut(comp: MarketPreCompute, totalPt: bigint) {
  const logP = BigInt(
    Math.floor(
      Math.exp(
        Number(((comp.feeRate - comp.rateAnchor) * comp.rateScalar) / ONE) /
          1e18,
      ) * 1e18,
    ),
  )
  const proportion = (logP * ONE) / (logP + ONE)
  const numerator = (proportion * (totalPt + comp.totalAsset)) / ONE
  const maxPtOut = totalPt - numerator
  return (maxPtOut * 999n) / 1000n
}

export function calcSlop(
  comp: MarketPreCompute,
  totalPt: bigint,
  ptToMarket: bigint,
) {
  const diffAssetPtToMarket = comp.totalAsset - ptToMarket
  const sumPt = ptToMarket + totalPt
  invariant(diffAssetPtToMarket > 0 && sumPt > 0)

  const part1 =
    (ptToMarket * (totalPt + comp.totalAsset) * ONE) /
    (sumPt * diffAssetPtToMarket)
  const part2 = log((sumPt * ONE) / diffAssetPtToMarket)
  const part3 = (ONE * ONE) / comp.rateScalar

  return comp.rateAnchor - ((part1 - part2) * part3) / ONE
}

export function calcMaxPtIn(marketState: MarketState, comp: MarketPreCompute) {
  let low = 0n
  let hi = comp.totalAsset - 1n
  while (low !== hi) {
    const mid = (low + hi + 1n) / 2n
    if (calcSlop(comp, marketState.totalPt, mid) < 0) hi = mid - 1n
    else low = mid
  }

  return low
}

export function getLowerRange(a: bigint, lowerBound: bigint) {
  return BigIntMath.max((a * (ONE - GUESS_RANGE_TWEAK)) / ONE, lowerBound)
}

export function getUpperRange(a: bigint, upperBound: bigint) {
  return BigIntMath.min((a * (ONE + GUESS_RANGE_TWEAK)) / ONE, upperBound)
}

export function initNoOffChain(
  estimation: bigint,
  lowerBound: bigint,
  upperBound: bigint,
): ApproxState {
  invariant(lowerBound <= upperBound)

  const startingGuess = BigIntMath.clamp(estimation, lowerBound, upperBound)
  const rangesLower = getLowerRange(startingGuess, lowerBound)
  const rangesUpper = getUpperRange(startingGuess, upperBound)

  return {
    stage: 'INITIAL',
    ranges: [rangesLower, rangesUpper],
    hardBounds: [lowerBound, upperBound],
    curGuess: startingGuess,
    startingGuess: startingGuess,
    maxIteration: 30,
    eps: 5e13,
  }
}

export function isSmallerApproxB(a: bigint, b: bigint, eps: bigint): boolean {
  return a <= b && a >= (b * (ONE - eps)) / ONE
}

export function isGreaterApproxB(a: bigint, b: bigint, eps: bigint): boolean {
  return a >= b && a <= (b * (ONE + eps)) / ONE
}

export function moveGuessToMiddle(state: ApproxState) {
  invariant(state.ranges[0] <= state.ranges[1])
  state.curGuess = (state.ranges[0] + state.ranges[1]) / 2n
}

export function transitionDown(
  state: ApproxState,
  excludeGuessFromRange: boolean,
) {
  state.ranges[1] = state.curGuess
  if (excludeGuessFromRange) {
    state.ranges[1]--
  }

  switch (state.stage) {
    case 'INITIAL': {
      state.stage = 'RANGE_SEARCHING'
      state.curGuess = state.ranges[0]
      return
    }
    case 'RANGE_SEARCHING': {
      invariant(state.curGuess !== state.hardBounds[0])

      if (state.curGuess !== state.ranges[0]) {
        state.stage = 'RESULT_FINDING'
        moveGuessToMiddle(state)
        return
      }
      const distToStartingGuess = state.startingGuess - state.ranges[0]
      const extendedLower = BigIntMath.max(
        state.ranges[0] - distToStartingGuess,
        state.hardBounds[0],
      )
      state.ranges[0] = extendedLower
      state.curGuess = extendedLower
      return
    }
    case 'RESULT_FINDING': {
      moveGuessToMiddle(state)
      return
    }
  }
}

export function transitionUp(
  state: ApproxState,
  excludeGuessFromRange: boolean,
) {
  state.ranges[0] = state.curGuess
  if (excludeGuessFromRange) {
    state.ranges[0]++
  }

  switch (state.stage) {
    case 'INITIAL': {
      state.stage = 'RANGE_SEARCHING'
      state.curGuess = state.ranges[1]
      return
    }
    case 'RANGE_SEARCHING': {
      invariant(state.curGuess !== state.hardBounds[1])

      if (state.curGuess !== state.ranges[1]) {
        state.stage = 'RESULT_FINDING'
        moveGuessToMiddle(state)
        return
      }

      const distFromStartingGuess = state.ranges[1] - state.startingGuess
      const extendedUpper = BigIntMath.min(
        state.ranges[1] + distFromStartingGuess,
        state.hardBounds[1],
      )
      state.ranges[1] = extendedUpper
      state.curGuess = extendedUpper
      return
    }
    case 'RESULT_FINDING': {
      moveGuessToMiddle(state)
      return
    }
  }
}

export function nextGuess(approx: ApproxParams) {
  if (approx.guessMin <= approx.guessMax)
    return (approx.guessMin + approx.guessMax) / 2n
  throw new Error('Slippage: guessMin > guessMax')
}
