import invariant from 'tiny-invariant'

import { type Address, getAddress, isAddressEqual } from 'viem'
import { WooFiError } from './error'
import type { WOOFiTokenState } from './types'
import { WooFiRPool } from './WooFiRPool'

const QUOTE_TOKEN_DECIMALS: bigint = 6n
const ORACLE_PRICE_DECIMALS: bigint = 8n
const BASE_FEE_RATE = 100000n

export class WoofiPoolCore {
  router: Address
  portal: Address
  quoteToken: Address
  currentFlow: number[]
  feeReceiver: Address
  tokenStates: WOOFiTokenState[]
  quoteReserve: bigint

  constructor(
    portal: Address,
    router: Address,
    quoteToken: Address,
    feeReceiver: Address,
    nablaPoolStates: WOOFiTokenState[],
  ) {
    this.tokenStates = nablaPoolStates
    this.router = router
    this.portal = portal
    this.quoteToken = quoteToken
    this.feeReceiver = feeReceiver
    this.currentFlow = this.tokenStates.map(() => 0)
    this.quoteReserve =
      this.tokenStates.find((s) =>
        isAddressEqual(s.token.address, this.quoteToken),
      )?.reserve ?? 0n
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'WooFiPoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
  }

  applyReserveDelta(index: number, delta: bigint) {
    invariant(
      index < this.tokenStates.length,
      'WooFiPoolCore.applyReserveDelta: invalid index',
    )

    this.tokenStates[index]!.reserve += delta
  }

  cleanTmpData() {
    this.currentFlow = this.tokenStates.map(() => 0)
  }

  createRPool(): WooFiRPool[] {
    const woofiRPools: WooFiRPool[] = []

    for (let i = 0; i < this.tokenStates.length; ++i) {
      for (let j = i + 1; j < this.tokenStates.length; ++j) {
        woofiRPools.push(
          new WooFiRPool(
            this,
            i,
            j,
            getAddress(this.tokenStates[i]!.token.address),
          ),
        )
      }
    }

    return woofiRPools
  }

  calcOutByIn(amountIn: number, index0: number, index1: number): number {
    const token0State = this.tokenStates[index0]
    invariant(token0State, 'WooFiCore.calcOutByIn: token0 not found')
    const token1State = this.tokenStates[index1]
    invariant(token1State, 'WooFiCore.calcOutByIn: token1 not found')

    const fromToken = token0State.token.address
    const toToken = token1State.token.address

    const amountInBigInt = BigInt(Math.floor(amountIn))

    if (
      this.tokenStates[index0]?.reserve! +
        amountInBigInt +
        BigInt(Math.floor(this.currentFlow[index0]!)) >
      this.tokenStates[index0]?.capBal!
    ) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: CapExceeded')
    }

    if (fromToken === this.quoteToken) {
      // toToken is baseToken
      return Number(this.sellQuoteInput(index1, amountInBigInt))
    } else if (toToken === this.quoteToken) {
      // fromToken is baseToken
      return Number(this.sellBaseInput(index0, amountInBigInt))
    } else {
      // fromToken and toToken both are baseToken
      return Number(this.swapBaseToBaseInput(index0, index1, amountInBigInt))
    }
  }

  calcInByOut(amountOut: number, index0: number, index1: number): number {
    const token0State = this.tokenStates[index0]
    invariant(token0State, 'WooFiCore.calcOutByIn: token0 not found')
    const token1State = this.tokenStates[index1]
    invariant(token1State, 'WooFiCore.calcOutByIn: token1 not found')

    const fromToken = token0State.token.address
    const toToken = token1State.token.address

    const amountOutBigInt = BigInt(Math.floor(amountOut))

    let amountIn = 0
    if (fromToken === this.quoteToken) {
      // toToken is baseToken
      amountIn = Number(this.sellQuoteOutput(index1, amountOutBigInt))
    } else if (toToken === this.quoteToken) {
      // fromToken is baseToken
      amountIn = Number(this.sellBaseOutput(index0, amountOutBigInt))
    } else {
      // fromToken and toToken both are baseToken
      amountIn = Number(
        this.swapBaseToBaseOutput(index0, index1, amountOutBigInt),
      )
    }

    if (
      this.tokenStates[index0]?.reserve! +
        BigInt(Math.floor(amountIn)) +
        BigInt(Math.floor(this.currentFlow[index0]!)) >
      this.tokenStates[index0]?.capBal!
    ) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: CapExceeded')
    }
    return amountIn
  }

  calcCurrentPriceWithoutFee(index0: number, index1: number): number {
    const token0State = this.tokenStates[index0]!
    const token1State = this.tokenStates[index1]!
    const fromToken = getAddress(token0State.token.address)
    const toToken = getAddress(token1State.token.address)
    const fromDecimals = BigInt(token0State.token.decimals)
    const toDecimals = BigInt(token1State.token.decimals)

    if (isAddressEqual(fromToken, this.quoteToken)) {
      // toToken is baseToken
      return (
        Number(this.sellQuoteInput(index1, 10n ** fromDecimals)) /
        Number(10n ** (fromDecimals - toDecimals))
      )
    } else if (isAddressEqual(toToken, this.quoteToken)) {
      // fromToken is baseToken
      return (
        Number(this.sellBaseInput(index0, 10n ** fromDecimals)) /
        Number(10n ** (fromDecimals - toDecimals))
      )
    } else {
      // fromToken and toToken both are baseToken
      return (
        Number(this.swapBaseToBaseInput(index0, index1, 10n ** fromDecimals)) /
        Number(10n ** (fromDecimals - toDecimals))
      )
    }
  }

  private sellQuoteInput(index1: number, quoteAmount: bigint): bigint {
    const token1State = this.tokenStates[index1]!

    const baseFeeRate = token1State.feeRate
    const baseMaxGamma = token1State.maxGamma
    const baseMaxNotionalSwap = token1State.maxNotionalSwap
    const basePrice = token1State.price
    const baseSpread = token1State.spread
    const baseCoeff = token1State.coeff
    const baseWoFeasible = token1State.woFeasible
    const baseDecimals = BigInt(token1State.token.decimals)

    const swapFee = (quoteAmount * baseFeeRate) / BASE_FEE_RATE
    const quoteAmountAfterFee = quoteAmount - swapFee

    const baseAmount = this.calcBaseAmountSellQuoteInput(
      quoteAmountAfterFee,
      baseMaxGamma,
      baseMaxNotionalSwap,
      basePrice,
      baseSpread,
      baseCoeff,
      baseWoFeasible,
      baseDecimals,
    )

    const baseReserve =
      token1State.reserve! + BigInt(Math.floor(this.currentFlow[index1]!))
    if (baseAmount > baseReserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientBaseReserve',
      )
    }

    return baseAmount
  }

  private sellBaseInput(index0: number, baseAmount: bigint): bigint {
    const token0State = this.tokenStates[index0]!
    const baseFeeRate = token0State.feeRate
    const baseMaxGamma = token0State.maxGamma
    const baseMaxNotionalSwap = token0State.maxNotionalSwap
    const basePrice = token0State.price
    const baseSpread = token0State.spread
    const baseCoeff = token0State.coeff
    const baseWoFeasible = token0State.woFeasible
    const baseDecimals = BigInt(token0State.token.decimals)

    const quoteAmount = this.calcQuoteAmountSellBaseInput(
      baseAmount,
      baseMaxGamma,
      baseMaxNotionalSwap,
      basePrice,
      baseSpread,
      baseCoeff,
      baseWoFeasible,
      baseDecimals,
    )

    const swapFee = (quoteAmount * baseFeeRate) / BASE_FEE_RATE
    return quoteAmount - swapFee
  }

  private sellQuoteOutput(index1: number, baseAmount: bigint): bigint {
    const token1State = this.tokenStates[index1]!

    const baseReserve =
      token1State.reserve! + BigInt(Math.floor(this.currentFlow[index1]!))
    if (baseAmount > baseReserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientBaseReserve',
      )
    }

    const baseFeeRate = token1State.feeRate
    const baseMaxGamma = token1State.maxGamma
    const baseMaxNotionalSwap = token1State.maxNotionalSwap
    const basePrice = token1State.price
    const baseSpread = token1State.spread
    const baseCoeff = token1State.coeff
    const baseWoFeasible = token1State.woFeasible
    const baseDecimals = BigInt(token1State.token.decimals)

    const quoteAmountAfterFee = this.calcBaseAmountSellQuoteOutput(
      baseAmount,
      baseMaxGamma,
      baseMaxNotionalSwap,
      basePrice,
      baseSpread,
      baseCoeff,
      baseWoFeasible,
      baseDecimals,
    )

    const quoteAmount =
      (quoteAmountAfterFee * BASE_FEE_RATE) / (BASE_FEE_RATE - baseFeeRate)

    return quoteAmount
  }

  private sellBaseOutput(index0: number, quoteAmountAfterFee: bigint): bigint {
    const token0State = this.tokenStates[index0]!
    const baseFeeRate = token0State.feeRate
    const baseMaxGamma = token0State.maxGamma
    const baseMaxNotionalSwap = token0State.maxNotionalSwap
    const basePrice = token0State.price
    const baseSpread = token0State.spread
    const baseCoeff = token0State.coeff
    const baseWoFeasible = token0State.woFeasible
    const baseDecimals = BigInt(token0State.token.decimals)

    const quoteAmount =
      (quoteAmountAfterFee * BASE_FEE_RATE) / (BASE_FEE_RATE - baseFeeRate)

    const quoteReserve =
      token0State.reserve + BigInt(Math.floor(this.currentFlow[index0]!))
    if (quoteAmount > quoteReserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientQuoteReserve',
      )
    }

    return this.calcQuoteAmountSellBaseOutput(
      quoteAmount,
      baseMaxGamma,
      baseMaxNotionalSwap,
      basePrice,
      baseSpread,
      baseCoeff,
      baseWoFeasible,
      baseDecimals,
    )
  }

  private calcBaseAmountSellQuoteInput(
    quoteAmountAfterFee: bigint,
    baseMaxGamma: bigint,
    baseMaxNotionalSwap: bigint,
    basePrice: bigint,
    baseSpread: bigint,
    baseCoeff: bigint,
    baseWoFeasible: boolean,
    baseDecimals: bigint,
  ): bigint {
    if (!baseWoFeasible) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OracleInfeasible')
    }
    if (basePrice <= 0) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OraclePriceHalted')
    }

    if (quoteAmountAfterFee > baseMaxNotionalSwap) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: NotionalSwapExceeded',
      )
    }

    const gamma =
      (quoteAmountAfterFee * baseCoeff) / 10n ** QUOTE_TOKEN_DECIMALS
    if (gamma > baseMaxGamma) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: GammaExceeded')
    }

    const baseUnit = 10n ** 18n

    const baseAmount =
      (((quoteAmountAfterFee *
        10n ** baseDecimals *
        10n ** ORACLE_PRICE_DECIMALS) /
        basePrice) *
        (baseUnit - gamma - baseSpread)) /
      baseUnit /
      10n ** QUOTE_TOKEN_DECIMALS

    return baseAmount
  }

  private calcQuoteAmountSellBaseInput(
    baseAmount: bigint,
    baseMaxGamma: bigint,
    baseMaxNotionalSwap: bigint,
    basePrice: bigint,
    baseSpread: bigint,
    baseCoeff: bigint,
    baseWoFeasible: boolean,
    baseDecimals: bigint,
  ): bigint {
    if (!baseWoFeasible) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OracleInfeasible')
    }
    if (basePrice <= 0) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OraclePriceHalted')
    }

    const notionalSwap =
      (baseAmount * basePrice * 10n ** QUOTE_TOKEN_DECIMALS) /
      10n ** baseDecimals /
      10n ** ORACLE_PRICE_DECIMALS
    if (notionalSwap > baseMaxNotionalSwap) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: NotionalSwapExceeded',
      )
    }

    const gamma =
      (baseAmount * basePrice * baseCoeff) /
      10n ** ORACLE_PRICE_DECIMALS /
      10n ** baseDecimals
    if (gamma > baseMaxGamma) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: GammaExceeded')
    }

    const baseUnit = 10n ** 18n

    const quoteAmount =
      (((baseAmount * basePrice * 10n ** QUOTE_TOKEN_DECIMALS) /
        10n ** ORACLE_PRICE_DECIMALS) *
        (baseUnit - gamma - baseSpread)) /
      baseUnit /
      10n ** baseDecimals

    return quoteAmount
  }

  private calcBaseAmountSellQuoteOutput(
    baseAmount: bigint,
    baseMaxGamma: bigint,
    baseMaxNotionalSwap: bigint,
    basePrice: bigint,
    baseSpread: bigint,
    baseCoeff: bigint,
    baseWoFeasible: boolean,
    baseDecimals: bigint,
  ): bigint {
    if (!baseWoFeasible) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OracleInfeasible')
    }
    if (basePrice <= 0) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OraclePriceHalted')
    }

    const baseUnit = 10n ** 18n
    const qd = 10n ** QUOTE_TOKEN_DECIMALS
    const pd = 10n ** ORACLE_PRICE_DECIMALS
    const bd = 10n ** baseDecimals

    const scaler = 10n ** 36n

    const a = (scaler * bd * pd * baseCoeff) / basePrice / baseUnit / qd ** 2n
    const b =
      (scaler * bd * pd * (baseSpread - baseUnit)) / basePrice / qd / baseUnit
    const c = scaler * baseAmount

    const delta = b ** 2n - 4n * a * c

    if (delta < 0n) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: DeltaLessThanZero')
    }

    const x1 = (-b + this.sqrt(delta)) / (2n * a)
    const x2 = (-b - this.sqrt(delta)) / (2n * a)

    const notionalValueWithQD = (basePrice * baseAmount * qd) / pd / bd
    const quoteAmountAfterFee =
      this.abs(x1 - notionalValueWithQD) < this.abs(x2 - notionalValueWithQD)
        ? x1
        : x2

    if (quoteAmountAfterFee < 0n) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: ResultLessThanZero')
    }

    if (quoteAmountAfterFee > baseMaxNotionalSwap) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: NotionalSwapExceeded',
      )
    }

    const gamma =
      (quoteAmountAfterFee * baseCoeff) / 10n ** QUOTE_TOKEN_DECIMALS
    if (gamma > baseMaxGamma) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: GammaExceeded')
    }

    return quoteAmountAfterFee
  }

  private calcQuoteAmountSellBaseOutput(
    quoteAmount: bigint,
    baseMaxGamma: bigint,
    baseMaxNotionalSwap: bigint,
    basePrice: bigint,
    baseSpread: bigint,
    baseCoeff: bigint,
    baseWoFeasible: boolean,
    baseDecimals: bigint,
  ): bigint {
    if (!baseWoFeasible) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OracleInfeasible')
    }
    if (basePrice <= 0) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: OraclePriceHalted')
    }

    const baseUnit = 10n ** 18n
    const qd = 10n ** QUOTE_TOKEN_DECIMALS
    const pd = 10n ** ORACLE_PRICE_DECIMALS
    const bd = 10n ** baseDecimals

    const scaler = 10n ** 36n

    const a = (scaler * basePrice ** 2n * qd * baseCoeff) / pd ** 2n / bd
    const b = (scaler * basePrice * qd * (baseSpread - baseUnit)) / pd
    const c = scaler * quoteAmount * baseUnit * bd

    const delta = b ** 2n - 4n * a * c

    if (delta < 0n) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: DeltaLessThanZero')
    }

    const x1 = (-b + this.sqrt(delta)) / (2n * a)
    const x2 = (-b - this.sqrt(delta)) / (2n * a)

    const notionalValueWithQD1 = (basePrice * x1 * qd) / pd / bd
    const notionalValueWithQD2 = (basePrice * x2 * qd) / pd / bd

    const baseAmount =
      this.abs(notionalValueWithQD1 - quoteAmount) <
      this.abs(notionalValueWithQD2 - quoteAmount)
        ? x1
        : x2

    if (baseAmount < 0n) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: ResultLessThanZero')
    }

    const notionalSwap =
      (baseAmount * basePrice * 10n ** QUOTE_TOKEN_DECIMALS) /
      10n ** baseDecimals /
      10n ** ORACLE_PRICE_DECIMALS
    if (notionalSwap > baseMaxNotionalSwap) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: NotionalSwapExceeded',
      )
    }

    const gamma =
      (baseAmount * basePrice * baseCoeff) /
      10n ** ORACLE_PRICE_DECIMALS /
      10n ** baseDecimals
    if (gamma > baseMaxGamma) {
      throw new WooFiError(this.uniqueID(), 'WOOFiSwapLib: GammaExceeded')
    }

    return baseAmount
  }

  private swapBaseToBaseInput(
    index0: number,
    index1: number,
    base1Amount: bigint,
  ): bigint {
    const token0State = this.tokenStates[index0]!
    const token1State = this.tokenStates[index1]!

    const base1FeeRate = token0State.feeRate
    const base2FeeRate = token1State.feeRate
    const base1MaxGamma = token0State.maxGamma
    const base2MaxGamma = token1State.maxGamma
    const base1MaxNotionalSwap = token0State.maxNotionalSwap
    const base2MaxNotionalSwap = token1State.maxNotionalSwap
    const base1Price = token0State.price
    const base2Price = token1State.price
    const base1Spread = token0State.spread
    const base2Spread = token1State.spread
    const base1Coeff = token0State.coeff
    const base2Coeff = token1State.coeff
    const base1WoFeasible = token0State.woFeasible
    const base2WoFeasible = token1State.woFeasible
    const base1Decimals = BigInt(token0State.token.decimals)
    const base2Decimals = BigInt(token1State.token.decimals)

    const feeRate = base1FeeRate >= base2FeeRate ? base1FeeRate : base2FeeRate
    const spread = base1Spread >= base2Spread ? base1Spread : base2Spread

    const quoteAmount = this.calcQuoteAmountSellBaseInput(
      base1Amount,
      base1MaxGamma,
      base1MaxNotionalSwap,
      base1Price,
      spread,
      base1Coeff,
      base1WoFeasible,
      base1Decimals,
    )

    const swapFee = (quoteAmount * feeRate) / BASE_FEE_RATE

    if (swapFee > this.quoteReserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientQuoteReserveAsSwapFee',
      )
    }
    const quoteAmountAfterFee = quoteAmount - swapFee

    const base2Amount = this.calcBaseAmountSellQuoteInput(
      quoteAmountAfterFee,
      base2MaxGamma,
      base2MaxNotionalSwap,
      base2Price,
      spread,
      base2Coeff,
      base2WoFeasible,
      base2Decimals,
    )

    const base2Reserve = token1State.reserve
    if (base2Amount > base2Reserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientBase2Reserve',
      )
    }

    return base2Amount
  }

  private swapBaseToBaseOutput(
    index0: number,
    index1: number,
    base2Amount: bigint,
  ): bigint {
    const token0State = this.tokenStates[index0]!
    const token1State = this.tokenStates[index1]!

    const base2Reserve = token0State.reserve
    if (base2Amount > base2Reserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientBase2Reserve',
      )
    }

    const base1FeeRate = token0State.feeRate
    const base2FeeRate = token1State.feeRate
    const base1MaxGamma = token0State.maxGamma
    const base2MaxGamma = token1State.maxGamma
    const base1MaxNotionalSwap = token0State.maxNotionalSwap
    const base2MaxNotionalSwap = token1State.maxNotionalSwap
    const base1Price = token0State.price
    const base2Price = token1State.price
    const base1Spread = token0State.spread
    const base2Spread = token1State.spread
    const base1Coeff = token0State.coeff
    const base2Coeff = token1State.coeff
    const base1WoFeasible = token0State.woFeasible
    const base2WoFeasible = token1State.woFeasible
    const base1Decimals = BigInt(token0State.token.decimals)
    const base2Decimals = BigInt(token1State.token.decimals)

    const feeRate = base1FeeRate >= base2FeeRate ? base1FeeRate : base2FeeRate
    const spread = base1Spread >= base2Spread ? base1Spread : base2Spread

    const quoteAmountAfterFee = this.calcBaseAmountSellQuoteOutput(
      base2Amount,
      base2MaxGamma,
      base2MaxNotionalSwap,
      base2Price,
      spread,
      base2Coeff,
      base2WoFeasible,
      base2Decimals,
    )
    const quoteAmount =
      (quoteAmountAfterFee * BASE_FEE_RATE) / (BASE_FEE_RATE - feeRate)

    const swapFee = quoteAmount - quoteAmountAfterFee
    if (swapFee > this.quoteReserve) {
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: InsufficientQuoteReserveAsSwapFee',
      )
    }

    const base1Amount = this.calcQuoteAmountSellBaseOutput(
      quoteAmount,
      base1MaxGamma,
      base1MaxNotionalSwap,
      base1Price,
      spread,
      base1Coeff,
      base1WoFeasible,
      base1Decimals,
    )

    return base1Amount
  }

  private sqrt(n: bigint): bigint {
    if (n < 0n)
      throw new WooFiError(
        this.uniqueID(),
        'WOOFiSwapLib: NegativeNumbersIsNotSupported',
      )
    if (n < 2n) return n

    let low = 1n
    let high = n
    let mid: bigint

    while (low <= high) {
      mid = (low + high) >> 1n
      const midSquared = mid * mid

      if (midSquared === n) {
        return mid
      } else if (midSquared < n) {
        low = mid + 1n
      } else {
        high = mid - 1n
      }
    }

    return high
  }

  private abs(x: bigint): bigint {
    return x < 0n ? -x : x
  }

  public uniqueID(): string {
    return `${this.router}`
  }
}
