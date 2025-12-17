import { getAddress } from 'viem'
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
import { ERC4626RPool, ERC4626SupportedDirection } from '../ERC4626RPool.js'
import { OpenStateError } from './error.js'

export enum Rounding {
  ROUND_DOWN = 0,
  ROUND_UP = 1,
}

const openStateSchema = createPoolSchema({
  token0: { type: 'token' },
  token1: { type: 'token' },
  address: { type: 'address' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  entryFee: { type: 'uint16' },
  exitFee: { type: 'uint16' },
  isExtractorFeeExempt: { type: 'uint8' },
  totalShares: { type: 'bigUInt' },
} as const)

export type OpenStateRPoolConfig = InferConfigFromSchema<typeof openStateSchema>

export class OpenStateRPool extends ERC4626RPool {
  static readonly schema: {
    poolTypeIndex: PoolTypeIndex
    fields: typeof openStateSchema
  } = {
    poolTypeIndex: PoolTypeIndex.OpenState,
    fields: openStateSchema,
  }

  public readonly MAX_FEE = 15_000
  public readonly FEE_PRECISION = 1_000_000
  public readonly BASIS_POINTS_DIVISOR = 10_000n

  public entryFee: number
  public exitFee: number
  public isExtractorFeeExempt: boolean
  public totalShares: bigint
  public declare cfg: OpenStateRPoolConfig

  constructor(cfg: OpenStateRPoolConfig) {
    super({
      // address of the vault
      address: getAddress(cfg.address),
      token0: cfg.token0,
      token1: cfg.token1,
      reserve0: cfg.reserve0,
      reserve1: cfg.reserve1,
      // Taken from
      swapGasCostBuy: routeGasEstimates.OPENSTATE_BUY,
      swapGasCostSell: routeGasEstimates.OPENSTATE_SELL,
      supportedDirection: ERC4626SupportedDirection.BOTH,
    })
    this.cfg = cfg
    this.isExtractorFeeExempt = cfg.isExtractorFeeExempt === 1
    this.entryFee = cfg.entryFee
    this.exitFee = cfg.exitFee
    this.totalShares = cfg.totalShares
  }

  readonly serializationSchema = OpenStateRPool.schema

  override getSerializableValues(): InferConfigFromSchema<
    typeof openStateSchema
  > {
    return {
      token0: this.token0,
      token1: this.token1,
      address: this.address,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      entryFee: this.entryFee,
      exitFee: this.exitFee,
      isExtractorFeeExempt: this.isExtractorFeeExempt ? 1 : 0,
      totalShares: this.totalShares,
    }
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)
  }

  static deserialize(ctx: DeserializationContext) {
    const cfg = deserializeToPoolSchema(ctx, openStateSchema)
    return new OpenStateRPool(cfg)
  }

  protected convertToAssetsWithOffset(shares: bigint, assets: bigint): bigint {
    return (
      (shares * (this.totalAssets() + assets)) / (this.totalSupply() + shares)
    )
  }

  protected deductFee(amount: number, fee: number): number {
    if (fee === 0) return amount
    const feeAmount = (amount * fee) / this.FEE_PRECISION
    return amount - feeAmount
  }

  protected addFeeBack(netAmount: number, fee: number): number {
    if (fee === 0) return netAmount
    return (netAmount * this.FEE_PRECISION) / (this.FEE_PRECISION - fee)
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction) {
      const shares = super.calcOutByIn(amountIn, direction)
      return {
        out: this.deductFee(
          Number(
            this.convertToAssetsWithOffset(
              BigInt(shares.out),
              BigInt(Math.round(amountIn)),
            ),
          ),
          this.isExtractorFeeExempt ? 0 : this.entryFee,
        ),
        gasSpent: shares.gasSpent,
      }
    } else {
      const maxWithdraw = this.getMaxWithdraw(false)
      this.checkAmounts(amountIn, maxWithdraw)

      return {
        out: this.deductFee(
          Number(amountIn),
          this.isExtractorFeeExempt ? 0 : this.exitFee,
        ),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  // Deposit fees applied on output
  // Redeem fees applied on input
  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      const shares = this.convertToShares(
        BigInt(
          Math.round(
            this.addFeeBack(
              amountOut,
              this.isExtractorFeeExempt ? 0 : this.entryFee,
            ),
          ),
        ),
      )
      const assets = super.calcInByOut(Number(shares), true)
      return {
        inp: assets.inp,
        gasSpent: assets.gasSpent,
      }
    } else {
      const inp = this.addFeeBack(
        amountOut,
        this.isExtractorFeeExempt ? 0 : this.exitFee,
      )
      const maxWithdraw = this.getMaxWithdraw(direction)
      this.checkAmounts(inp, maxWithdraw)

      return {
        inp: this.addFeeBack(
          amountOut,
          this.isExtractorFeeExempt ? 0 : this.exitFee,
        ),
        gasSpent: this.swapGasCostSell,
      }
    }
  }

  private getMaxWithdraw(direction: boolean) {
    const { result } = this.splitSubtractBps(
      this.totalShares,
      direction ? BigInt(this.entryFee) : BigInt(this.exitFee),
      Rounding.ROUND_DOWN,
    )
    return this.convertToAssets(result)
  }

  private checkAmounts(amount: number, maxLimit: bigint) {
    if (BigInt(Math.floor(amount)) > maxLimit) {
      throw new OpenStateError(
        this.uniqueID(),
        'OpenState: amount exceeds max limit',
      )
    }
  }

  mulDiv(
    x: bigint,
    y: bigint,
    denominator: bigint,
    roundingMode: Rounding,
  ): bigint {
    if (denominator === 0n) throw new Error('division by zero')

    const prod = x * y
    const q = prod / denominator
    if (roundingMode === Rounding.ROUND_UP) {
      const r = prod % denominator
      if (r !== 0n) return q + 1n
    }
    return q
  }

  subtractBps(
    inputAmount: bigint,
    basisPoints: bigint,
    roundingMode: Rounding,
  ): bigint {
    const bpsDiv = this.BASIS_POINTS_DIVISOR
    if (basisPoints < bpsDiv) {
      const numeratorBps = bpsDiv - basisPoints
      return this.mulDiv(inputAmount, numeratorBps, bpsDiv, roundingMode)
    }
    return 0n
  }

  splitSubtractBps(
    inputAmount: bigint,
    basisPoints: bigint,
    roundingMode: Rounding,
  ): { result: bigint; removed: bigint } {
    if (basisPoints === 0n) {
      return { result: inputAmount, removed: 0n }
    }
    const result = this.subtractBps(inputAmount, basisPoints, roundingMode)
    return { result, removed: inputAmount - result }
  }

  // returns 1 after converting to assets (ibgt:osbgt => 1:1)
  override calcCurrentPriceWithoutFee(_direction: boolean): number {
    return 1
  }

  override uniqueID(): string {
    return `osbgt-${this.address}`
  }
}
