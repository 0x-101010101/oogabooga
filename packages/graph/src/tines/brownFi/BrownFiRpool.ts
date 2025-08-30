import type { Address } from 'viem'
import type { BrownFiChainId } from '../../config/brownFi.js'
import LowLiquidityError from '../../error/LowLiquidityError.js'
import { routeGasEstimates } from '../../router/index.js'
import { RPool, type RToken } from '../RPool.js'
import { PoolType } from '../types'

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
  baseOraclePrice: bigint
  quoteOraclePrice: bigint
  decimalShift: bigint
  qti: bigint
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
    baseOraclePrice: bigint,
    quoteOraclePrice: bigint,
    decimalShift: bigint,
    qti: bigint,
    updateFeeData: string[],
  ) {
    super(
      address,
      token0,
      token1,
      fee / 1000,
      reserve0,
      reserve1,
      Number(BigInt(fee) * 10000n),
      routeGasEstimates.BROWN_FI_BUY,
      routeGasEstimates.BROWN_FI_SELL,
    )
    this.chainId = chainId
    this.router = router
    this.updateFeeData = updateFeeData
    this.reserve0Number = Number(reserve0 || '0')
    this.reserve1Number = Number(reserve1 || '0')
    this.kappa = kappa || this.Q128
    this.baseOraclePrice = baseOraclePrice
    this.quoteOraclePrice = quoteOraclePrice
    this.decimalShift = decimalShift
    this.qti = qti
  }

  private fromatFee = () => BigInt(this.fee * 1000)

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
      if (this.mulDivRoundingUp(oPrice, amountIn, this.Q128) < reserveOut) {
        temp1 = reserveOut - this.mulDivRoundingUp(oPrice, amountIn, this.Q128)
        temp1 = temp1 * temp1
      } else {
        temp1 = this.mulDivRoundingUp(oPrice, amountIn, this.Q128) - reserveOut
        temp1 = temp1 * temp1
      }
    } else {
      if (this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) < amountIn) {
        temp1 = amountIn - this.mulDivRoundingUp(oPrice, reserveOut, this.Q128)
        temp1 = temp1 * temp1
      } else {
        temp1 = this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) - amountIn
        temp1 = temp1 * temp1
      }
    }
    const temp2: bigint =
      this.mulDivRoundingUp(oPrice, amountIn, this.Q128) *
      this.mulDivRoundingUp(kappa, reserveOut, this.Q128) *
      2n
    return temp1 + temp2
  }

  calcOutByIn(_amountIn: number, direction: boolean) {
    const [reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const amountIn = BigInt(Math.floor(_amountIn))
    const oPrice = this.fetchOraclePrice(
      this.baseOraclePrice,
      this.quoteOraclePrice,
      8,
    )

    const kappa = this.kappa || this.Q128
    if (amountIn <= 0n) {
      return {
        out: 0,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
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
          (this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) * amountIn) /
          (this.mulDivRoundingUp(oPrice, amountIn, this.Q128) + reserveOut)
      } else {
        amountOut =
          (amountIn * reserveOut) /
          (this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) + amountIn)
      }
    } else {
      const sqrtDelta = BigInt(
        Math.round(
          Math.sqrt(
            Number(this.delta(amountIn, reserveOut, kappa, oPrice, direction)),
          ),
        ),
      )
      if (direction) {
        const numerator =
          this.mulDivRoundingUp(oPrice, amountIn, this.Q128) +
          reserveOut -
          sqrtDelta
        // (2 - K)
        const denominator = this.Q128 * 2n - kappa
        amountOut = this.mulDivRoundingUp(numerator, this.Q128, denominator)
      } else {
        const numerator =
          this.mulDivRoundingUp(oPrice, reserveOut, this.Q128) +
          amountIn -
          sqrtDelta
        const denominator = this.mulDivRoundingUp(
          oPrice,
          this.Q128 * 2n - kappa,
          this.Q128,
        )
        amountOut = this.mulDivRoundingUp(numerator, this.Q128, denominator)
      }
    }

    return {
      out: Number(
        this.mulDivRoundingUp(
          amountOut,
          this.FEE_DENOMINATOR - this.fromatFee(),
          this.FEE_DENOMINATOR,
        ),
      ),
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

    const [reserveIn, reserveOut] = direction
      ? [this.reserve0, this.reserve1]
      : [this.reserve1, this.reserve0]

    const oPrice = this.fetchOraclePrice(
      this.baseOraclePrice,
      this.quoteOraclePrice,
      8,
    )
    const kappa = this.kappa || this.Q128
    const amountOut = BigInt(Math.floor(_amountOut))

    if (reserveIn <= 0n || reserveOut <= 0n) {
      // BrownFi RPool: Insufficient reserves (calcOutByIn)
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
    }
    const amountOutWithFee = this.mulDivRoundingUp(
      amountOut,
      this.FEE_DENOMINATOR,
      this.FEE_DENOMINATOR - this.fromatFee(),
    )

    if (amountOutWithFee * 10n >= reserveOut * 9n) {
      // BrownFi RPool: Insufficient Output amount (calcOutByIn)
      return {
        inp: Number.POSITIVE_INFINITY,
        gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
      }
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

  calcCurrentPriceWithoutFee(direction: boolean): number {
    let price: number
    const oPrice = this.fetchOraclePrice(
      this.baseOraclePrice,
      this.quoteOraclePrice,
      8,
    )

    if (this.qti === 0n) {
      if (this.decimalShift > 0n) {
        price =
          Number(10n ** this.decimalShift * this.Q128) /
          Number(oPrice * 10n ** this.decimalShift)
      } else if (this.decimalShift < 0n) {
        price = Number(this.Q128) / Number(oPrice * 10n ** -this.decimalShift)
      } else {
        price = Number(this.Q128) / Number(oPrice)
      }
    } else {
      if (this.decimalShift > 0n) {
        price = Number(oPrice) / Number(this.Q128 * 10n ** this.decimalShift)
      } else if (this.decimalShift < 0n) {
        price = Number(oPrice) / Number(10n ** -this.decimalShift * this.Q128)
      } else {
        price = Number(oPrice) / Number(this.Q128)
      }
    }

    // Fixed direction logic
    if (direction) return this.qti === 0n ? 1 / price : price
    return this.qti === 0n ? price : 1 / price
  }

  fetchOraclePrice(price1: bigint, price2: bigint, decimals: number): bigint {
    if (price1 < 0n || price2 < 0n) {
      throw new Error('fetchOraclePrice: Negative price not supported')
    }
    if (price2 === 0n) {
      throw new Error('fetchOraclePrice: Division by zero in price ratio')
    }

    const price = (price1 * 10n ** BigInt(decimals)) / price2

    if (this.qti === 0n) {
      if (this.decimalShift > 0n) {
        return this.mulDiv(
          10n ** BigInt(decimals) * 10n ** this.decimalShift,
          this.Q128,
          price,
        )
      } else if (this.decimalShift < 0n) {
        return this.mulDiv(
          10n ** BigInt(decimals),
          this.Q128,
          price * 10n ** -this.decimalShift,
        )
      } else {
        return this.mulDiv(10n ** BigInt(decimals), this.Q128, price)
      }
    } else {
      if (this.decimalShift > 0n) {
        return this.mulDiv(
          price,
          this.Q128,
          10n ** BigInt(decimals) * 10n ** this.decimalShift,
        )
      } else if (this.decimalShift < 0n) {
        return this.mulDiv(
          price * 10n ** -this.decimalShift,
          this.Q128,
          10n ** BigInt(decimals),
        )
      } else {
        return this.mulDiv(price, this.Q128, 10n ** BigInt(decimals))
      }
    }
  }

  private mulDiv(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('mulDiv: Division by zero')
    }
    return (a * b) / denominator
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
