import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { PoolTypeIndex } from '../router/PoolTypeIndex.js'
import {
  deserializeToPoolSchema,
  serializeFromPoolSchema,
} from '../serializer/SerialisationHelpers.js'
import {
  createPoolSchema,
  type InferConfigFromSchema,
} from '../serializer/schema/PoolSchemaBuilder.js'
import type {
  DeserializationContext,
  SerializationContext,
} from '../serializer/types.js'
import { RPool } from './RPool.js'
import { PoolType } from './types.js'

const iberaSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  deposits: { type: 'bigUInt' },
  totalSupply: { type: 'bigUInt' },
  feeReceivorBalance: { type: 'bigUInt' },
  shareholderFees: { type: 'bigUInt' },
  feeShareholders: { type: 'uint64' },
} as const)

export class IBeraRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.IBera,
    fields: iberaSchema,
  }

  totalSupply: bigint
  deposits: bigint
  feeReceivorBalance: bigint
  shareholderFees: bigint
  feeShareholders: number

  constructor(public cfg: InferConfigFromSchema<typeof iberaSchema>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      -1n, // deposits
      -1n, // totalSupply
      0,
      routeGasEstimates.MINT_IBERA,
      0, // currently burn is not allowed
    )
    this.feeReceivorBalance = cfg.feeReceivorBalance
    this.shareholderFees = cfg.shareholderFees
    this.feeShareholders = cfg.feeShareholders
    this.totalSupply = cfg.totalSupply
    this.deposits = cfg.deposits
  }

  readonly serializationSchema = IBeraRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof iberaSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      deposits: this.deposits,
      totalSupply: this.totalSupply,
      feeReceivorBalance: this.feeReceivorBalance,
      shareholderFees: this.shareholderFees,
      feeShareholders: this.feeShareholders,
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
    const cfg = deserializeToPoolSchema(ctx, iberaSchema)
    return new IBeraRPool(cfg)
  }

  override updateReserves(_reserve0: bigint, _reserve1: bigint) {
    throw new Error('Method not implemented.')
  }

  override poolType(): PoolType {
    return PoolType.IBera
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (!direction) {
      const feeShareHolders = Number(this.feeShareholders)
      const feeReceivorBalance = Number(this.feeReceivorBalance)
      const shareholderFees = Number(this.shareholderFees)
      const totalSupply = Number(this.totalSupply)

      let compoundAmount = feeReceivorBalance - shareholderFees
      let fees = 0

      if (this.feeShareholders > 0) {
        fees = compoundAmount / feeShareHolders
        compoundAmount -= fees
      }

      // Apply compound effect to deposits
      const depositsAfterCompound = Number(this.deposits) + compoundAmount

      // If either totalSupply or deposits is zero, the exchange rate is 1:1
      if (depositsAfterCompound === 0 || totalSupply === 0) {
        return 1
      }

      // Calculate price as iBERA per BERA
      const iberaPerBera = totalSupply / depositsAfterCompound

      // Return the price in the requested direction
      return direction ? iberaPerBera : 1 / iberaPerBera
    }

    // 0 means that the other side is not supported
    return 0
  }

  override getReserve0() {
    return this.deposits
  }
  override getReserve1() {
    return this.totalSupply
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    return Math.floor(this.calcOutByIn(amountIn, direction).out)
  }

  public updateReceivorBalance(receivorBalance: bigint) {
    this.feeReceivorBalance = receivorBalance
    this.cfg.feeReceivorBalance = receivorBalance
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    const feeShareHolders = Number(this.feeShareholders)
    const feeReceivorBalance = Number(this.feeReceivorBalance)
    const shareholderFees = Number(this.shareholderFees)
    const totalSupply = Number(this.totalSupply)

    let compoundAmount = feeReceivorBalance - shareholderFees
    let fees = 0

    if (this.feeShareholders > 0) {
      fees = compoundAmount / feeShareHolders
      compoundAmount -= fees
    }

    const depositsAfterCompound = Number(this.deposits) + compoundAmount

    let shares: number
    if (depositsAfterCompound !== 0 && totalSupply !== 0) {
      shares = (totalSupply * amountIn) / depositsAfterCompound
    } else {
      shares = amountIn
    }

    if (shares === 0) {
      throw new Error('Invalid shares: calculated shares is zero')
    }

    return {
      out: shares,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    const feeShareHolders = Number(this.feeShareholders)
    const feeReceivorBalance = Number(this.feeReceivorBalance)
    const shareholderFees = Number(this.feeShareholders)
    const totalSupply = Number(this.totalSupply)
    let compoundAmount = feeReceivorBalance - shareholderFees
    let fees = 0

    if (feeShareHolders > 0) {
      fees = compoundAmount / feeShareHolders
      compoundAmount -= fees
    }

    const depositsAfterCompound = Number(this.deposits) + compoundAmount

    let amountIn

    if (depositsAfterCompound !== 0 && totalSupply !== 0) {
      // Reverse the mint calculation formula: shares = (totalSupply * amount) / deposits
      // So: amount = (shares * deposits) / totalSupply
      amountIn = (amountOut * depositsAfterCompound) / totalSupply
    } else {
      // Initial case: first deposit or after full withdrawal
      amountIn = amountOut
    }

    if (amountIn === 0) {
      throw new Error('Invalid input amount: calculated amount is zero')
    }

    return {
      inp: amountIn,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override uniqueID(): string {
    return `infrared-${this.address}`
  }

  override alwaysAppropriateForPricing() {
    return true
  }
}
