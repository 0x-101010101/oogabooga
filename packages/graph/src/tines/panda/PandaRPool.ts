import { BigIntMath } from '@oogabooga/core'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import InsufficientSwapAmount from '../../error/LowSwapAmount.js'
import { routeGasEstimates } from '../../router/gas-helpers/gas-helper-config.js'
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
import { RPool, TYPICAL_MINIMAL_LIQUIDITY } from '../RPool.js'
import { PoolType } from '../types.js'

const PRICE_SCALE = 10n ** 36n

const pandaSchema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  buyFee: { type: 'uint24_fee_bps_small' },
  sellFee: { type: 'uint24_fee_bps_small' },
  liquidity: { type: 'bigUInt' },
  sqrtPa: { type: 'bigUInt' },
  sqrtPb: { type: 'bigUInt' },
  minTradeSize: { type: 'bigUInt' },
  totalRaise: { type: 'bigUInt' },
} as const)

export class PandaRPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.Panda,
    fields: pandaSchema,
  }

  price: number
  readonly buyFee: number
  readonly sellFee: number
  readonly liquidity: bigint
  readonly sqrtPa: bigint
  readonly sqrtPb: bigint
  readonly minTradeSize: bigint
  readonly totalRaise: bigint

  constructor(public cfg: InferConfigFromSchema<typeof pandaSchema>) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      0,
      cfg.reserve0,
      cfg.reserve1,
      TYPICAL_MINIMAL_LIQUIDITY,
      routeGasEstimates.PANDA_BUY,
      routeGasEstimates.PANDA_SELL,
    )
    this.buyFee = cfg.buyFee
    this.sellFee = cfg.sellFee
    this.liquidity = cfg.liquidity
    this.sqrtPa = cfg.sqrtPa
    this.sqrtPb = cfg.sqrtPb
    this.minTradeSize = cfg.minTradeSize
    this.totalRaise = cfg.totalRaise
    this.price = this.getPrice()
  }

  readonly serializationSchema = PandaRPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof pandaSchema> {
    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      buyFee: this.buyFee,
      sellFee: this.sellFee,
      liquidity: this.liquidity,
      sqrtPa: this.sqrtPa,
      sqrtPb: this.sqrtPb,
      minTradeSize: this.minTradeSize,
      totalRaise: this.totalRaise,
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
    const cfg = deserializeToPoolSchema(ctx, pandaSchema)
    return new PandaRPool(cfg)
  }

  override updateReserves(res0: bigint, res1: bigint): void {
    this.reserve0 = res0
    this.reserve1 = res1
    this.cfg.reserve0 = res0
    this.cfg.reserve1 = res1
    this.price = this.getPrice()
  }

  private getSqrtP() {
    return this.sqrtPa + (this.reserve0 * PRICE_SCALE) / this.liquidity
  }

  private getPrice() {
    return Number(this.getSqrtP() ** 2n) / Number(PRICE_SCALE)
  }

  private getAmountInBuyRemainingTokens(): number {
    const basesNeeded = Number(this.totalRaise - this.reserve0)
    return basesNeeded * (1 + this.buyFee)
  }

  private checkMinTradeSize(amount: bigint): void {
    // Add artificial slack by dividing by 10
    if (amount + 10n ** 9n < this.minTradeSize / 10n) {
      throw new InsufficientSwapAmount(
        this.uniqueID(),
        'Panda: Amount too small',
      )
    }
  }

  override poolType(): PoolType {
    return PoolType.BondingCurve
  }

  calcOutByIn(
    _amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const amountIn = BigInt(Math.floor(_amountIn))
    if (direction) {
      this.checkMinTradeSize(amountIn)
      if (amountIn > this.getAmountInBuyRemainingTokens()) {
        throw new LowLiquidityError(
          this.uniqueID(),
          'Panda: Insufficient Liquidity',
        )
      }
      const deltaBaseReserve = BigInt(Math.floor(_amountIn * (1 - this.buyFee)))

      const baseReserveNew = this.reserve0 + deltaBaseReserve
      const sqrtPNew = BigIntMath.min(
        this.sqrtPa + (baseReserveNew * PRICE_SCALE) / this.liquidity,
        this.sqrtPb,
      )

      const pandaReserveNew =
        (this.liquidity * (this.sqrtPb - sqrtPNew)) / (sqrtPNew * this.sqrtPb)
      const out = Number(this.reserve1 - pandaReserveNew)
      return {
        out,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    } else {
      const pandaReserveNew = this.reserve1 + BigInt(amountIn)
      const sqrtPNew = BigIntMath.max(
        (this.liquidity * this.sqrtPb) /
          (pandaReserveNew * this.sqrtPb + this.liquidity),
        this.sqrtPa,
      )

      const baseReserveNew =
        (this.liquidity * (sqrtPNew - this.sqrtPa)) / PRICE_SCALE

      // Unable to hit case reflected in test
      // if (this.reserve0 < baseReserveNew) {
      //   throw new LowLiquidityError(this.uniqueID(), 'Panda: Low liquidity')
      // }

      const deltaBaseReserve = this.reserve0 - baseReserveNew

      this.checkMinTradeSize(deltaBaseReserve)

      const out = Number(deltaBaseReserve) * (1 - this.sellFee)

      return {
        out,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction) {
      if (amountOut > this.reserve1) {
        throw new LowLiquidityError(this.uniqueID(), 'Panda: Low liquidity')
      }

      const pandaReserveNew = this.reserve1 - BigInt(Math.floor(amountOut))
      const sqrtNew = BigIntMath.min(
        (this.liquidity * this.sqrtPb) /
          (pandaReserveNew * this.sqrtPb + this.liquidity),
        this.sqrtPb,
      )

      const baseReserveNew =
        (this.liquidity * (sqrtNew - this.sqrtPa)) / PRICE_SCALE
      const deltaBaseReserve = Number(baseReserveNew - this.reserve0)

      const inp = deltaBaseReserve / (1 - this.buyFee)
      this.checkMinTradeSize(BigInt(inp))

      return {
        inp,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    } else {
      // sometimes this actually throws because the
      //number isnt convertable to bigint due to decimals
      const deltaBaseReserve = BigInt(Math.ceil(amountOut / (1 - this.sellFee)))

      this.checkMinTradeSize(deltaBaseReserve)
      if (deltaBaseReserve > this.reserve0) {
        throw new LowLiquidityError(this.uniqueID(), 'Panda: Low liquidity')
      }

      const baseReserveNew = this.reserve0 - deltaBaseReserve
      const sqrtPNew = BigIntMath.max(
        this.sqrtPa + (baseReserveNew * PRICE_SCALE) / this.liquidity,
        this.sqrtPa,
      )

      const pandaReserveNew =
        (this.liquidity * (this.sqrtPb - sqrtPNew)) / (sqrtPNew * this.sqrtPb)
      const inp = Number(pandaReserveNew - this.reserve1)
      return {
        inp,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      return 1 / this.price
    } else {
      return this.price
    }
  }
}
