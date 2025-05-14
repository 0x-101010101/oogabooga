import type { Address, Hex } from 'viem'
import type { BrownFiChainId } from '../../config/brownFi.js'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import { routeGasEstimates } from '../../router/index.js'
import { PoolType, RPool, type RToken } from '../RPool.js'
import {
  BrownFiInsufficentInputAmount,
  BrownFiInsufficentOutPutAmount,
} from './errors.js'

export interface BrownFiPoolParams {
  kappa: bigint
  fee: number
  oraclePrice: bigint
  decimalShift: bigint
  qti: bigint
}

export class BrownFiRPool extends RPool {
  private readonly FEE_DENOMINATOR = 10000n
  private readonly Q128 = 1n << 128n

  reserve0Number: number
  reserve1Number: number
  kappa: bigint
  oraclePrice: bigint
  decimalShift: bigint
  qti: bigint
  priceFeedId: Hex
  updateFeeData: string[]
  router: Address
  chainId: BrownFiChainId

  constructor(
    chainId: BrownFiChainId,
    router: Address,
    address: Address,
    token0: RToken,
    token1: RToken,
    reserve0: bigint,
    reserve1: bigint,
    kappa: bigint,
    fee: number,
    oraclePrice: bigint,
    decimalShift: bigint,
    qti: bigint,
    priceFeedId: Hex,
    updateFeeData: string[],
  ) {
    super(
      address,
      token0,
      token1,
      fee,
      reserve0,
      reserve1,
      Number(BigInt(fee) * 10000n),
      routeGasEstimates.BROWN_FI_BUY,
      routeGasEstimates.BROWN_FI_SELL,
    )
    this.chainId = chainId
    this.router = router
    this.updateFeeData = updateFeeData
    this.priceFeedId = priceFeedId
    this.reserve0Number = Number(reserve0 || '0')
    this.reserve1Number = Number(reserve1 || '0')
    this.kappa = kappa || this.Q128
    this.oraclePrice = oraclePrice
    this.decimalShift = decimalShift
    this.qti = qti
  }

  override updateReserves(res0: bigint, res1: bigint) {
    this.reserve0 = res0
    this.reserve0Number = Number(res0)
    this.reserve1 = res1
    this.reserve1Number = Number(res1)
  }

  addReserves(res0: bigint, res1: bigint): boolean {
    const updatedRes0 = this.reserve0 + res0
    const updatedRes1 = this.reserve1 + res1
    this.updateReserves(updatedRes0, updatedRes1)
    return true
  }

  override poolType(): PoolType {
    return PoolType.BrownFi
  }

  private mulDivRoundingUp(a: bigint, b: bigint, denominator: bigint): bigint {
    const product = a * b
    let result = product / denominator
    if (product % denominator > 0n) {
      result = result + 1n
    }
    return result
  }

  private delta(
    amountIn: bigint,
    reserveOut: bigint,
    kappa: bigint,
    oPrice: bigint,
    isSell: boolean,
  ): bigint {
    let temp1: bigint
    if (isSell) {
      const priceTimesAmount = this.mulDivRoundingUp(
        oPrice,
        amountIn,
        this.Q128,
      )
      temp1 =
        priceTimesAmount < reserveOut
          ? reserveOut - priceTimesAmount
          : priceTimesAmount - reserveOut
      temp1 = temp1 * temp1
    } else {
      const priceTimesReserve = this.mulDivRoundingUp(
        oPrice,
        reserveOut,
        this.Q128,
      )
      temp1 =
        priceTimesReserve < amountIn
          ? amountIn - priceTimesReserve
          : priceTimesReserve - amountIn
      temp1 = temp1 * temp1
    }
    const temp2: bigint =
      this.mulDivRoundingUp(oPrice, amountIn, this.Q128) *
      this.mulDivRoundingUp(kappa, reserveOut, this.Q128) *
      2n
    return temp1 + temp2
  }

  calcInByOut(
    _amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    const [reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const oPrice = this.fetchOraclePrice(
      this.oraclePrice,
      8,
      this.qti,
      this.decimalShift,
    )
    const kappa = this.kappa || this.Q128

    const amountOut = Math.floor(_amountOut)
    if (BigInt(amountOut) <= 0n) {
      throw new BrownFiInsufficentOutPutAmount(
        this.uniqueID(),
        `BrownFi RPool: Insufficent Output amount (calcOutByIn)`,
      )
    }
    if (reserveIn <= 0n || reserveOut <= 0n) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'BrownFi RPool: Insufficient reserves (calcOutByIn)',
      )
    }
    // Adding fee
    const amountOutWithFee = this.mulDivRoundingUp(
      BigInt(amountOut),
      this.FEE_DENOMINATOR,
      this.FEE_DENOMINATOR - BigInt(this.fee),
    )

    if (amountOutWithFee * 10n >= reserveOut * 9n) {
      throw new BrownFiInsufficentOutPutAmount(
        this.uniqueID(),
        `BrownFi RPool: Insufficent Output amount (calcOutByIn)`,
      )
    }

    const r = this.mulDivRoundingUp(
      kappa,
      amountOutWithFee,
      reserveOut - amountOutWithFee,
    )

    let avgPrice: bigint
    let amountIn: bigint

    if (direction) {
      avgPrice = this.mulDivRoundingUp(
        this.Q128 * 2n + r,
        this.Q128,
        oPrice * 2n,
      )
      amountIn = this.mulDivRoundingUp(amountOutWithFee, avgPrice, this.Q128)
    } else {
      avgPrice = this.mulDivRoundingUp(
        oPrice,
        this.Q128 * 2n + r,
        this.Q128 * 2n,
      )
      amountIn = this.mulDivRoundingUp(amountOutWithFee, avgPrice, this.Q128)
    }

    return {
      inp: Number(amountIn),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcOutByIn(
    _amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    const [reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const oPrice = this.fetchOraclePrice(
      this.oraclePrice,
      8,
      this.qti,
      this.decimalShift,
    )
    const kappa = this.kappa || this.Q128

    const amountIn = Math.floor(_amountIn)
    if (amountIn <= 0n) {
      throw new BrownFiInsufficentInputAmount(
        this.uniqueID(),
        `BrownFi RPool: Insufficent Input amount (calcInByOut)`,
      )
    }
    if (reserveIn <= 0n || reserveOut <= 0n) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'BrownFi RPool: Insufficient reserves (calcInByOut)',
      )
    }

    let amountOut: bigint

    if (kappa === this.Q128 * 2n) {
      if (direction) {
        amountOut =
          (this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) *
            BigInt(amountIn)) /
          (this.mulDivRoundingUp(oPrice, BigInt(amountIn), this.Q128) +
            reserveOut)
      } else {
        amountOut =
          (BigInt(amountIn) * reserveOut) /
          (this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) +
            BigInt(amountIn))
      }
    } else {
      const sqrtDelta = BigInt(
        Math.round(
          Math.sqrt(
            Number(
              this.delta(
                BigInt(amountIn),
                reserveOut,
                kappa,
                oPrice,
                direction,
              ),
            ),
          ),
        ),
      )
      if (direction) {
        const numerator =
          this.mulDivRoundingUp(oPrice, BigInt(amountIn), this.Q128) +
          reserveOut -
          sqrtDelta
        const denominator = this.Q128 * 2n - kappa
        amountOut = this.mulDivRoundingUp(numerator, this.Q128, denominator)
      } else {
        const numerator =
          this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) +
          BigInt(amountIn) -
          sqrtDelta
        // P * (2 - K)
        const denominator = this.mulDivRoundingUp(
          oPrice,
          this.Q128 * 2n - kappa,
          this.Q128,
        )
        amountOut = this.mulDivRoundingUp(numerator, this.Q128, denominator)
      }
    }

    const inpNumber = this.mulDivRoundingUp(
      amountOut,
      this.FEE_DENOMINATOR - BigInt(this.fee),
      this.FEE_DENOMINATOR,
    )
    return {
      out: Number(inpNumber),
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    let price: number
    const oPrice = this.fetchOraclePrice(
      this.oraclePrice,
      8,
      this.qti,
      this.decimalShift,
    )
    if (this.qti === 0n) {
      if (this.decimalShift > 0n) {
        price = Number(10n ** this.decimalShift * this.Q128) / Number(oPrice)
      } else if (this.decimalShift < 0n) {
        price = Number(this.Q128) / Number(oPrice * 10n ** -this.decimalShift)
      } else {
        price = Number(this.Q128) / Number(oPrice)
      }
    } else {
      if (this.decimalShift > 0n) {
        price = Number(oPrice * 10n ** this.decimalShift) / Number(this.Q128)
      } else if (this.decimalShift < 0n) {
        price = Number(oPrice) / Number(10n ** -this.decimalShift * this.Q128)
      } else {
        price = Number(oPrice) / Number(this.Q128)
      }
    }

    if (direction) return this.qti === 0n ? 1 / price : price
    return this.qti === 0n ? price : 1 / price
  }

  calcPrice(
    _amountIn: number,
    direction: boolean,
    takeFeeIntoAccount: boolean,
  ): number {
    return (
      this.calcCurrentPriceWithoutFee(direction) *
      (takeFeeIntoAccount ? 1 - this.fee : 1)
    )
  }

  fetchOraclePrice(
    price: bigint,
    decimals: number,
    qti: bigint,
    decimalShift: bigint,
  ): bigint {
    if (price < 0n) {
      throw new Error('fetchOraclePrice: Negative price not supported')
    }

    if (qti === 0n) {
      if (decimalShift > 0n) {
        return this.mulDivRoundingUp(
          10n ** BigInt(decimals) * 10n ** decimalShift,
          this.Q128,
          price,
        )
      } else if (decimalShift < 0n) {
        return this.mulDivRoundingUp(
          10n ** BigInt(decimals),
          this.Q128,
          price * 10n ** -decimalShift,
        )
      } else {
        return this.mulDivRoundingUp(10n ** BigInt(decimals), this.Q128, price)
      }
    } else {
      if (decimalShift > 0n) {
        return this.mulDivRoundingUp(
          price,
          this.Q128,
          10n ** BigInt(decimals) * 10n ** decimalShift,
        )
      } else if (decimalShift < 0n) {
        return this.mulDivRoundingUp(
          price * 10n ** -decimalShift,
          this.Q128,
          10n ** BigInt(decimals),
        )
      } else {
        return this.mulDivRoundingUp(price, this.Q128, 10n ** BigInt(decimals))
      }
    }
  }

  calcInputByPrice(
    _price: number,
    _direction: boolean,
    _takeFeeIntoAccount: boolean,
  ): number {
    return 0 // Placeholder
  }

  getLiquidity() {
    return Math.sqrt(this.reserve0Number * this.reserve1Number)
  }
}
