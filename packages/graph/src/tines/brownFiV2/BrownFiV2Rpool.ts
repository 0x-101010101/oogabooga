import type { Address, Hex } from 'viem'
import { hexToBytes } from 'viem'
import type { BrownFiV2ChainId } from '../../config/brownFiV2.js'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import { SplitByteStream } from '../../router/ByteStreamSplitter.js'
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
import { PoolType } from '../types'

const FEE_DECIMALS = 1e8

const brownFiV2Schema = createPoolSchema({
  address: { type: 'address' },
  token0: { type: 'token' },
  token1: { type: 'token' },
  chainId: { type: 'uint24' },
  router: { type: 'address' },
  reserve0: { type: 'bigUInt' },
  reserve1: { type: 'bigUInt' },
  price0: { type: 'bigUInt' },
  price1: { type: 'bigUInt' },
  kappa: { type: 'bigUInt' },
  lambda: { type: 'bigUInt' },
  rawFee: { type: 'uint24' },
  updateFeeDataChunks: {
    type: 'array',
    elementType: { type: 'bytes32' },
  },
  updateFeeDataOriginalLength: { type: 'uint24' },
} as const)

export class BrownFiV2RPool extends RPool {
  static readonly schema = {
    poolTypeIndex: PoolTypeIndex.BrownFiV2,
    fields: brownFiV2Schema,
  }

  private readonly Q64 = 1n << 64n
  private readonly PRECISION = 100000000n // 10^8
  private readonly DECIMALS = 18n

  kappa: bigint
  updateFeeData: Hex
  router: Address
  chainId: BrownFiV2ChainId
  price0: bigint
  price1: bigint
  lambda: bigint
  rawFee: bigint

  constructor(
    public cfg: Omit<
      InferConfigFromSchema<typeof brownFiV2Schema>,
      'updateFeeDataChunks' | 'updateFeeDataOriginalLength'
    > & {
      updateFeeData: Hex
    },
  ) {
    super(
      cfg.address,
      cfg.token0,
      cfg.token1,
      Number(cfg.rawFee) / FEE_DECIMALS,
      cfg.reserve0,
      cfg.reserve1,
      undefined,
      routeGasEstimates.BROWNFI_V2_SWAP,
      routeGasEstimates.BROWNFI_V2_SWAP,
    )
    this.chainId = cfg.chainId as BrownFiV2ChainId
    this.router = cfg.router
    this.updateFeeData = cfg.updateFeeData
    this.price0 = cfg.price0
    this.price1 = cfg.price1
    this.lambda = cfg.lambda
    this.kappa = cfg.kappa
    this.rawFee = BigInt(cfg.rawFee)
  }

  readonly serializationSchema = BrownFiV2RPool.schema

  getSerializableValues(): InferConfigFromSchema<typeof brownFiV2Schema> {
    const [chunks, originalLength] = SplitByteStream.splitBytes(
      this.updateFeeData,
    )
    // Convert Uint8Array chunks to Hex for bytes32 serialization
    const hexChunks = chunks.map(
      (chunk) =>
        `0x${Array.from(chunk)
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('')}` as Hex,
    )

    return {
      address: this.address,
      token0: this.token0,
      token1: this.token1,
      chainId: this.chainId,
      router: this.router,
      reserve0: this.reserve0,
      reserve1: this.reserve1,
      price0: this.price0,
      price1: this.price1,
      kappa: this.kappa,
      lambda: this.lambda,
      rawFee: Number(this.rawFee),
      updateFeeDataChunks: hexChunks,
      updateFeeDataOriginalLength: originalLength,
    }
  }

  serialize(ctx: SerializationContext) {
    const schema = this.serializationSchema
    const values = this.getSerializableValues()

    ctx.stream.str16(ctx.liquidityProvider)
    ctx.stream.uint8(schema.poolTypeIndex)

    serializeFromPoolSchema(ctx, schema.fields, values)
  }

  static deserialize(ctx: DeserializationContext): BrownFiV2RPool {
    const cfg = deserializeToPoolSchema(ctx, brownFiV2Schema)

    // Reconstruct updateFeeData from chunks array
    const chunks = cfg.updateFeeDataChunks.map((hexChunk) =>
      hexToBytes(hexChunk),
    )
    const updateFeeData = SplitByteStream.joinBytesHex(
      chunks,
      cfg.updateFeeDataOriginalLength,
    )

    // Remove the serialization-only fields from cfg
    const {
      updateFeeDataChunks: _chunks,
      updateFeeDataOriginalLength: _length,
      ...poolCfg
    } = cfg

    return new BrownFiV2RPool({
      ...poolCfg,
      updateFeeData,
    })
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve1 = res1
  }

  addReserves(res0: bigint, res1: bigint): boolean {
    const updatedRes0 = this.reserve0 + res0
    const updatedRes1 = this.reserve1 + res1
    this.updateReserves(updatedRes0, updatedRes1)
    return true
  }

  override poolType(): PoolType {
    return PoolType.BrownFiV2
  }

  // Helper function to mimic FullMath.mulDiv with bigint
  private mulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('mulDiv: Division by zero')
    }
    return (a * b) / denominator
  }

  // Helper function to calculate square root
  private sqrt(value: bigint): bigint {
    if (value === 0n) return 0n
    let x = value
    let y = (value + 1n) / 2n
    while (y < x) {
      x = y
      y = (value / x + x) / 2n
    }
    return x
  }

  // Helper function to convert raw amount to default decimals amount
  private parseRawToDefaultDecimals(
    tokenDecimals: number,
    amount: bigint,
  ): bigint {
    const tokenDecimalsBig = BigInt(tokenDecimals)
    return tokenDecimalsBig > this.DECIMALS
      ? amount / 10n ** (tokenDecimalsBig - this.DECIMALS)
      : amount * 10n ** (this.DECIMALS - tokenDecimalsBig)
  }

  // Helper function to convert default decimals amount to raw amount
  private parseDefaultDecimalsToRaw(
    tokenDecimals: number,
    amount: bigint,
  ): bigint {
    const tokenDecimalsBig = BigInt(tokenDecimals)
    return tokenDecimalsBig > this.DECIMALS
      ? amount * 10n ** (tokenDecimalsBig - this.DECIMALS)
      : amount / 10n ** (this.DECIMALS - tokenDecimalsBig)
  }

  // Helper function to get skewness-adjusted prices
  private getSkewnessPrice(
    priceA: bigint,
    priceB: bigint,
    reserveA: bigint,
    reserveB: bigint,
    lambda: bigint,
  ): [bigint, bigint] {
    if (lambda === 0n) {
      return [priceA, priceB]
    }

    const reserveAPrice = reserveA * priceA
    const reserveBPrice = reserveB * priceB

    const reservePriceDiff =
      reserveAPrice >= reserveBPrice
        ? reserveAPrice - reserveBPrice
        : reserveBPrice - reserveAPrice
    const reservePriceSum = reserveAPrice + reserveBPrice
    const s = this.mulDiv(reservePriceDiff, lambda, reservePriceSum)

    const q64PlusS = this.Q64 + s
    const q64MinusS = this.Q64 - s

    return reserveAPrice >= reserveBPrice
      ? [
          this.mulDiv(priceA, q64MinusS, this.Q64),
          this.mulDiv(priceB, q64PlusS, this.Q64),
        ]
      : [
          this.mulDiv(priceA, q64PlusS, this.Q64),
          this.mulDiv(priceB, q64MinusS, this.Q64),
        ]
  }

  // Helper function to compute left numerator for complex formula
  private computeLeftNumerator(
    amountIn: bigint,
    priceIn: bigint,
    priceOut: bigint,
    reserveOut: bigint,
  ): bigint {
    return priceOut * reserveOut + priceIn * amountIn
  }

  // Helper function to compute left sqrt term for complex formula
  private computeLeftSqrt(
    amountIn: bigint,
    priceIn: bigint,
    priceOut: bigint,
    reserveOut: bigint,
  ): bigint {
    const temp =
      this.mulDiv(amountIn, priceIn, this.Q64) >
      this.mulDiv(reserveOut, priceOut, this.Q64)
        ? this.mulDiv(amountIn, priceIn, this.Q64) -
          this.mulDiv(reserveOut, priceOut, this.Q64)
        : this.mulDiv(reserveOut, priceOut, this.Q64) -
          this.mulDiv(amountIn, priceIn, this.Q64)
    return temp * temp
  }

  // Helper function to compute right sqrt term for complex formula
  private computeRightSqrt(
    amountIn: bigint,
    priceIn: bigint,
    priceOut: bigint,
    reserveOut: bigint,
    k: bigint,
  ): bigint {
    return (
      this.mulDiv(priceIn * priceOut, k, this.Q64 * this.Q64) *
      this.mulDiv(reserveOut * amountIn, 2n, this.Q64)
    )
  }

  calcOutByIn(_amountIn: number, direction: boolean) {
    if (_amountIn <= 0)
      return {
        out: 0,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }

    const [_reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const [tokenInDecimals, tokenOutDecimals] = direction
      ? [this.token0.decimals, this.token1.decimals]
      : [this.token1.decimals, this.token0.decimals]

    if (reserveOut <= 0n)
      throw new LowLiquidityError(this.uniqueID(), 'INSUFFICIENT_LIQUIDITY')

    let amountIn = BigInt(Math.floor(_amountIn))

    // Parse raw amounts to default decimals (18)
    const parsedAmountIn = this.parseRawToDefaultDecimals(
      tokenInDecimals,
      amountIn,
    )
    const parsedReserveOut = this.parseRawToDefaultDecimals(
      tokenOutDecimals,
      reserveOut,
    )
    // Get prices with skewness adjustment
    const [adjustedPrice0, adjustedPrice1] = this.getSkewnessPrice(
      this.price0,
      this.price1,
      this.parseRawToDefaultDecimals(this.token0.decimals, this.reserve0),
      this.parseRawToDefaultDecimals(this.token1.decimals, this.reserve1),
      this.lambda,
    )

    const [priceIn, priceOut] = direction
      ? [adjustedPrice0, adjustedPrice1]
      : [adjustedPrice1, adjustedPrice0]

    // Apply fee to amount in
    amountIn = this.mulDiv(
      parsedAmountIn,
      this.PRECISION,
      this.PRECISION + this.rawFee,
    )

    let amountOut: bigint

    if (this.kappa === 2n * this.Q64) {
      // Constant product formula
      amountOut = this.mulDiv(
        parsedReserveOut * amountIn,
        priceIn,
        priceOut * parsedReserveOut + amountIn * priceIn,
      )
    } else {
      // Complex formula using square root
      const leftNumerator = this.computeLeftNumerator(
        amountIn,
        priceIn,
        priceOut,
        parsedReserveOut,
      )
      const leftSqrt = this.computeLeftSqrt(
        amountIn,
        priceIn,
        priceOut,
        parsedReserveOut,
      )
      const rightSqrt = this.computeRightSqrt(
        amountIn,
        priceIn,
        priceOut,
        parsedReserveOut,
        this.kappa,
      )
      const denominator = this.mulDiv(
        priceOut,
        2n * this.Q64 - this.kappa,
        this.Q64,
      )

      const sqrtTerm = this.sqrt(leftSqrt + rightSqrt)
      amountOut = (leftNumerator - this.Q64 * sqrtTerm) / denominator
    }

    // Parse default decimals back to raw
    return {
      out: Number(this.parseDefaultDecimalsToRaw(tokenOutDecimals, amountOut)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(_amountOut: number, direction: boolean) {
    // Using 1 due to potential rounding
    if (_amountOut < 1)
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }

    const amountOut = BigInt(Math.floor(_amountOut))

    // Extract reserves and parameters from pool state
    const [_reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const [tokenInDecimals, tokenOutDecimals] = direction
      ? [this.token0.decimals, this.token1.decimals]
      : [this.token1.decimals, this.token0.decimals]

    if (reserveOut <= 0n) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    // Check max 80% of reserve constraint
    if (amountOut * 10n >= reserveOut * 8n) {
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }

    // Parse to default decimals
    const parsedAmountOut = this.parseRawToDefaultDecimals(
      tokenOutDecimals,
      amountOut,
    )
    const parsedReserveOut = this.parseRawToDefaultDecimals(
      tokenOutDecimals,
      reserveOut,
    )

    // Get prices with skewness adjustment
    const [priceIn, priceOut] = this.getSkewnessPrice(
      direction ? this.price0 : this.price1,
      direction ? this.price1 : this.price0,
      this.parseRawToDefaultDecimals(this.token0.decimals, this.reserve0),
      this.parseRawToDefaultDecimals(this.token1.decimals, this.reserve1),
      this.lambda,
    )

    // Calculate price impact: R = (K * dx) / (x - dx)
    const priceImpact = this.mulDiv(
      this.kappa * this.Q64,
      parsedAmountOut,
      this.Q64 * (parsedReserveOut - parsedAmountOut),
    )

    // Calculate amount in based on price impact
    let amountIn = this.mulDiv(
      parsedAmountOut,
      this.mulDiv(priceOut, priceImpact + this.Q64 * 2n, priceIn),
      this.Q64 * 2n,
    )

    // Apply fee
    amountIn = this.mulDiv(
      amountIn,
      this.PRECISION + this.rawFee,
      this.PRECISION,
    )

    // Parse default decimals to raw
    return {
      inp: Number(this.parseDefaultDecimalsToRaw(tokenInDecimals, amountIn)),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const [adjustedPrice0, adjustedPrice1] = this.getSkewnessPrice(
      this.price0,
      this.price1,
      this.parseRawToDefaultDecimals(this.token0.decimals, this.reserve0),
      this.parseRawToDefaultDecimals(this.token1.decimals, this.reserve1),
      this.lambda,
    )

    const adjustedPrice0Num = Number(
      this.parseRawToDefaultDecimals(this.token0.decimals, adjustedPrice0),
    )
    const adjustedPrice1Num = Number(
      this.parseRawToDefaultDecimals(this.token1.decimals, adjustedPrice1),
    )

    const price = direction
      ? adjustedPrice0Num / adjustedPrice1Num
      : adjustedPrice1Num / adjustedPrice0Num

    return price
  }

  getLiquidity() {
    return Math.sqrt(Number(this.reserve0) * Number(this.reserve1))
  }
}
