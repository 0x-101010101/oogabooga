import { BigIntMath } from '@oogabooga/core'
import invariant from 'tiny-invariant'
import { type Address, maxUint256 } from 'viem'
import ExpiredMarketError from '../../error/ExpiredMarketError'
import PendleMathError from '../../error/PendleMathError'
import { routeGasEstimates } from '../../router'
import { RPool } from '../RPool'
import { PoolType, type RToken } from '../types'
import {
  calcMaxPtIn,
  calcMaxPtOut,
  calcTrade,
  estimateAmount,
  getExchangeRateFromImpliedRate,
  getMarketPreCompute,
  initNoOffChain,
  isSmallerApproxB,
  nextGuess,
  transitionDown,
  transitionUp,
} from './PendleMath'
import type { ApproxParams, MarketPreCompute, MarketState } from './types'

/**
 * Token0 is the SY token, token1 is the PT token
 */
export class PendleMarketRPool extends RPool {
  marketState: MarketState
  comp: MarketPreCompute
  pyIndex: bigint
  currTimestamp: bigint

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    marketState: MarketState,
    pyIndex: bigint,
    currTimestamp: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      // Standard fee not applicable
      0,
      marketState.totalSy,
      marketState.totalPt,
      undefined,
      routeGasEstimates.PENDLE_MARKET_BUY,
      routeGasEstimates.PENDLE_MARKET_SELL,
    )
    this.marketState = marketState
    this.pyIndex = pyIndex
    this.currTimestamp = currTimestamp
    this.comp = getMarketPreCompute(
      this.marketState,
      this.pyIndex,
      this.currTimestamp,
    )
  }

  private get isExpired() {
    return Number(this.marketState.expiry) < Math.floor(Date.now() / 1000)
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (this.isExpired) {
      throw new ExpiredMarketError(this.uniqueID(), 'Pool already expired')
    }

    const amountInB = BigInt(Math.floor(amountIn))
    try {
      if (direction) {
        // Deposit SY -> PT
        const estimatedPtOut = estimateAmount(
          this.marketState,
          this.currTimestamp,
          this.pyIndex,
          amountInB,
          true,
        )
        const approxState = initNoOffChain(
          estimatedPtOut,
          0n,
          calcMaxPtOut(this.comp, this.marketState.totalPt),
        )

        for (let iter = 0; iter < approxState.maxIteration; iter++) {
          const { netSyToAccount } = calcTrade(
            this.marketState,
            this.comp,
            this.pyIndex,
            approxState.curGuess,
          )

          const amountOut = BigIntMath.abs(netSyToAccount)

          if (amountOut <= amountInB) {
            if (
              isSmallerApproxB(amountOut, amountInB, BigInt(approxState.eps))
            ) {
              return {
                out: Number(approxState.curGuess),
                gasSpent: this.swapGasCostBuy,
              }
            }
            transitionUp(approxState, false)
          } else {
            transitionDown(approxState, true)
          }
        }

        throw new Error('Max iterations reached')
      } else {
        // Redeem PT -> SY
        const { netSyToAccount } = calcTrade(
          this.marketState,
          this.comp,
          this.pyIndex,
          -amountInB,
        )
        return {
          out: Math.round(Number(netSyToAccount)),
          gasSpent: this.swapGasCostSell,
        }
      }
    } catch (error) {
      throw new PendleMathError(
        this.uniqueID(),
        error instanceof Error ? error?.message : 'unexpected error',
      )
    }
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (this.isExpired) {
      throw new ExpiredMarketError(this.uniqueID(), 'Pool already expired')
    }

    const amountOutB = BigInt(Math.floor(amountOut))
    try {
      if (direction) {
        // Buy SY -> PT
        const { netSyToAccount } = calcTrade(
          this.marketState,
          this.comp,
          this.pyIndex,
          amountOutB,
        )
        return {
          inp: -Math.round(Number(netSyToAccount)),
          gasSpent: this.swapGasCostBuy,
        }
      } else {
        // Sell PT -> SY
        const approx = {
          eps: 10n ** 14n,
          guessMin: 0n,
          guessMax: BigIntMath.min(
            maxUint256,
            calcMaxPtIn(this.marketState, this.comp),
          ),
        } satisfies ApproxParams
        invariant(approx.guessMin < approx.guessMax)

        for (let iter = 0; iter < 256; iter++) {
          const guess = nextGuess(approx)

          const { netSyToAccount: amountOut } = calcTrade(
            this.marketState,
            this.comp,
            this.pyIndex,
            -guess,
          )

          if (amountOut >= amountOutB) {
            if (isSmallerApproxB(amountOut, amountOutB, BigInt(approx.eps))) {
              return { inp: Number(guess), gasSpent: this.swapGasCostSell }
            }
            approx.guessMax = guess
          } else {
            approx.guessMin = guess
          }
        }
        throw new Error('Max iterations reached')
      }
    } catch (error) {
      throw new PendleMathError(
        this.uniqueID(),
        error instanceof Error ? error?.message : 'unexpected error',
      )
    }
  }

  override calcCurrentPriceWithoutFee(direction: boolean): number {
    const assetToPtRate = getExchangeRateFromImpliedRate(
      this.marketState.lastLnImpliedRate,
      this.marketState.expiry - this.currTimestamp,
    )
    const rate = (Number(assetToPtRate) / 1e18) * (Number(this.pyIndex) / 1e18)
    if (direction) return rate
    else return 1 / rate
  }

  override poolType(): PoolType {
    return PoolType.PendlePTMarket
  }

  override uniqueID(): string {
    return `PM:${this.address}-${this.token0.address}-${this.token1.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
