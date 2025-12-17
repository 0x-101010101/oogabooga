import { BigIntMath } from '@oogabooga/core'
import invariant from 'tiny-invariant'
import { maxUint256 } from 'viem'
import ExpiredMarketError from '../../error/ExpiredMarketError.js'
import PendleMathError from '../../error/PendleMathError.js'
import { routeGasEstimates } from '../../router/index.js'
import { PoolTypeIndex } from '../../router/PoolTypeIndex.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../../serializer/schema/PoolSchemaBuilder.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../../serializer/types.js'
import { RPool } from '../RPool.js'
import { PoolType } from '../types.js'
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
} from './PendleMath.js'
import type { ApproxParams, MarketPreCompute, MarketState } from './types.js'

const pendleMarketSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  pyIndex: { type: 'bigUInt' },
  currTimestamp: { type: 'uint32' },
} as const)

export type PendleMarketRPoolConfig = InferConfigFromSchema<
  typeof pendleMarketSchema
> & {
  marketState: MarketState
}

/**
 * Token0 is the SY token, token1 is the PT token
 */
export class PendleMarketRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.PendleMarket,
    fields: pendleMarketSchema,
  }

  marketState: MarketState
  comp: MarketPreCompute
  pyIndex: bigint
  currTimestamp: bigint

  constructor(public cfg: PendleMarketRPoolConfig) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      // Standard fee not applicable
      0,
      cfg.marketState.totalSy,
      cfg.marketState.totalPt,
      undefined,
      routeGasEstimates.PENDLE_MARKET_BUY,
      routeGasEstimates.PENDLE_MARKET_SELL,
    )
    this.marketState = cfg.marketState
    this.pyIndex = cfg.pyIndex
    this.currTimestamp = BigInt(cfg.currTimestamp)
    this.comp = getMarketPreCompute(
      this.marketState,
      this.pyIndex,
      this.currTimestamp,
    )
  }

  readonly serializationSchema = PendleMarketRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof pendleMarketSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      pyIndex: this.pyIndex,
      currTimestamp: Number(this.currTimestamp),
    }
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)

    // Handle marketState object manually
    ctx.stream.bigUInt(this.marketState.totalPt)
    ctx.stream.bigUInt(this.marketState.totalSy)
    ctx.stream.bigInt(this.marketState.scalarRoot)
    ctx.stream.uint32(Number(this.marketState.expiry))
    ctx.stream.bigUInt(this.marketState.lnFeeRateRoot)
    ctx.stream.uint8(this.marketState.reserveFeePercent)
    ctx.stream.bigUInt(this.marketState.lastLnImpliedRate)
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(
      ctx,
      pendleMarketSchema,
    ) as PendleMarketRPoolConfig

    // Handle marketState object manually
    const marketState: MarketState = {
      totalPt: ctx.stream.bigUInt(),
      totalSy: ctx.stream.bigUInt(),
      scalarRoot: ctx.stream.bigInt(),
      expiry: BigInt(ctx.stream.uint32()),
      lnFeeRateRoot: ctx.stream.bigUInt(),
      reserveFeePercent: ctx.stream.uint8(),
      lastLnImpliedRate: ctx.stream.bigUInt(),
    }
    cfg.marketState = marketState

    return new PendleMarketRPool(cfg)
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
