import { toLowerCaseAddress } from '@oogabooga/core'
import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { BalancerV2Error } from '../../../error'
import { routeGasEstimates } from '../../../router'
import {
  type BalV2PoolConstructorParams,
  BalV2PoolCore,
} from '../BalV2PoolCore'
import {
  CURVEMATH_MAX_36,
  CURVEMATH_MAX_DIFF_36,
  ONE_18,
  ONE_36,
  ONE_TO_THE_THIRTEEN_NUM_36,
} from '../FXMath'
import { BalV2FXRPool } from './BalV2FXRPool'

export type BalV2FXPoolCoreConstructorParams = BalV2PoolConstructorParams & {
  alpha: bigint
  beta: bigint
  lambda: bigint
  delta: bigint
  epsilon: bigint
  tokenFxOracleDecimals: number[]
  tokenLatestFxPrices: bigint[]
}

export class BalV2FXPoolCore extends BalV2PoolCore {
  public alpha: bigint
  public beta: bigint
  public lambda: bigint
  public delta: bigint
  public epsilon: bigint
  public tokenFxOracleDecimals: number[]
  public tokenLatestFxPrices: bigint[]

  constructor({
    vault,
    tokens,
    poolId,
    reserves,
    alpha,
    beta,
    lambda,
    delta,
    epsilon,
    tokenFxOracleDecimals,
    tokenLatestFxPrices,
  }: BalV2FXPoolCoreConstructorParams) {
    super({ vault, tokens, poolId, reserves, fee: epsilon })
    this.alpha = alpha
    this.beta = beta
    this.lambda = lambda
    this.delta = delta
    this.epsilon = epsilon
    this.tokenFxOracleDecimals = tokenFxOracleDecimals
    this.tokenLatestFxPrices = tokenLatestFxPrices
  }

  public static convertFromQ64Math(n: bigint) {
    return (n * BigInt(1e18)) / 2n ** 64n
  }

  public getTradeTokenMetadata(inputIndex: number, outputIndex: number) {
    const reserveOut = this.reserves[outputIndex]
    const reserveIn = this.reserves[inputIndex]
    const tokenIn = this.tokens[inputIndex]
    const tokenOut = this.tokens[outputIndex]
    const tokenInLatestFxPrice = this.tokenLatestFxPrices[inputIndex]
    const tokenOutLatestFxPrice = this.tokenLatestFxPrices[outputIndex]
    const tokenInfxOracleDecimals = this.tokenFxOracleDecimals[inputIndex]
    const tokenOutfxOracleDecimals = this.tokenFxOracleDecimals[outputIndex]

    invariant(reserveOut)
    invariant(reserveIn)
    invariant(tokenIn)
    invariant(tokenOut)
    invariant(tokenInLatestFxPrice)
    invariant(tokenOutLatestFxPrice)
    invariant(tokenInfxOracleDecimals)
    invariant(tokenOutfxOracleDecimals)

    return {
      reserveOut,
      reserveIn,
      tokenIn,
      tokenOut,
      tokenInLatestFxPrice,
      tokenOutLatestFxPrice,
      tokenInfxOracleDecimals,
      tokenOutfxOracleDecimals,
    }
  }

  getParsedFxPoolData(
    amount: bigint,
    inputIndex: number,
    outputIndex: number,
    inByOut: boolean,
    direction: boolean,
  ) {
    const {
      reserveOut,
      reserveIn,
      tokenIn,
      tokenOut,
      tokenInLatestFxPrice,
      tokenOutLatestFxPrice,
      tokenInfxOracleDecimals,
      tokenOutfxOracleDecimals,
    } = this.getTradeTokenMetadata(inputIndex, outputIndex)

    const amount36 = amount * 10n ** (36n - BigInt(tokenIn.decimals))

    const tokenInReserveNumeraire36 = direction
      ? this.viewNumeraireAmount(
          reserveOut * 10n ** 36n,
          tokenOut.decimals,
          tokenOutLatestFxPrice,
          tokenOutfxOracleDecimals,
        )
      : this.viewNumeraireAmount(
          reserveIn * 10n ** 36n,
          tokenIn.decimals,
          tokenInLatestFxPrice,
          tokenInfxOracleDecimals,
        )

    const tokenOutReserveNumeraire36 = direction
      ? this.viewNumeraireAmount(
          reserveIn * 10n ** 36n,
          tokenIn.decimals,
          tokenInLatestFxPrice,
          tokenInfxOracleDecimals,
        )
      : this.viewNumeraireAmount(
          reserveOut * 10n ** 36n,
          tokenOut.decimals,
          tokenOutLatestFxPrice,
          tokenOutfxOracleDecimals,
        )

    const exchangeRate36 = direction
      ? (tokenOutLatestFxPrice * ONE_36) /
        10n ** BigInt(tokenOutfxOracleDecimals)
      : (tokenInLatestFxPrice * ONE_36) / 10n ** BigInt(tokenInfxOracleDecimals)

    const givenAmountInNumeraire36 = this.calculateGivenAmountInNumeraire(
      inByOut,
      {
        decimalsIn: tokenIn.decimals,
        decimalsOut: tokenOut.decimals,
        tokenInLatestFXPrice: tokenInLatestFxPrice,
        tokenOutLatestFXPrice: tokenOutLatestFxPrice,
        tokenInfxOracleDecimals: tokenInfxOracleDecimals,
        tokenOutfxOracleDecimals: tokenOutfxOracleDecimals,
      },
      amount36,
    )

    const globalLiquidity36 =
      tokenInReserveNumeraire36 + tokenOutReserveNumeraire36

    const originalBalances36 = [
      tokenOutReserveNumeraire36,
      tokenInReserveNumeraire36,
    ]

    const newBalances36 = direction
      ? [
          tokenOutReserveNumeraire36 + givenAmountInNumeraire36,
          tokenInReserveNumeraire36 - givenAmountInNumeraire36,
        ]
      : [
          tokenOutReserveNumeraire36 - givenAmountInNumeraire36,
          tokenInReserveNumeraire36 + givenAmountInNumeraire36,
        ]

    return {
      alpha36: this.alpha * ONE_18,
      beta36: this.beta * ONE_18,
      delta36: this.delta * ONE_18,
      epsilon36: this.epsilon * ONE_18,
      lambda36: this.lambda * ONE_18,
      baseTokenRate36: exchangeRate36,
      oldGlobalLiquidity36: globalLiquidity36,
      newGlobalLiquidity36: globalLiquidity36,
      oldBalances36: originalBalances36,
      newBalances36,
      givenAmountInNumeraire36,
    }
  }

  public calculateGivenAmountInNumeraire(
    isOriginSwap: boolean,
    poolPairData: {
      decimalsIn: number
      decimalsOut: number
      tokenInLatestFXPrice: bigint
      tokenOutLatestFXPrice: bigint
      tokenInfxOracleDecimals: number
      tokenOutfxOracleDecimals: number
    },
    amount36: bigint,
  ): bigint {
    if (isOriginSwap) {
      return this.viewNumeraireAmount(
        amount36 * 10n ** BigInt(poolPairData.decimalsIn),
        poolPairData.decimalsIn,
        poolPairData.tokenInLatestFXPrice,
        poolPairData.tokenInfxOracleDecimals,
      )
    }

    return this.viewNumeraireAmount(
      amount36 * 10n ** BigInt(poolPairData.decimalsOut),
      poolPairData.decimalsOut,
      poolPairData.tokenOutLatestFXPrice,
      poolPairData.tokenOutfxOracleDecimals,
    )
  }

  public updatePrice(tokenAddresses: Address[], price: bigint) {
    tokenAddresses.forEach((tokenAddress) => {
      const tokenIndex = this.tokens.findIndex(
        ({ address }) =>
          toLowerCaseAddress(address as Address) ===
          toLowerCaseAddress(tokenAddress),
      )
      if (tokenIndex !== -1) {
        this.tokenLatestFxPrices[tokenIndex] = price
      }
    })
  }

  public updateGreeks({
    alpha,
    beta,
    delta,
    epsilon,
    lambda,
  }: Pick<
    BalV2FXPoolCoreConstructorParams,
    'alpha' | 'lambda' | 'delta' | 'beta' | 'epsilon'
  >) {
    this.alpha = alpha
    this.beta = beta
    this.lambda = lambda
    this.delta = delta
    this.epsilon = epsilon

    this.fee = epsilon
  }

  override updateCore({
    alpha,
    beta,
    lambda,
    delta,
    epsilon,
    tokenLatestFxPrices,
    tokenFxOracleDecimals,
    ...baseParams
  }: BalV2FXPoolCoreConstructorParams): void {
    super.updateCore({ ...baseParams, fee: epsilon })
    this.alpha = alpha
    this.beta = beta
    this.lambda = lambda
    this.delta = delta
    this.epsilon = epsilon
    this.tokenLatestFxPrices = tokenLatestFxPrices
    this.tokenFxOracleDecimals = tokenFxOracleDecimals
  }

  public calculateMicroFee(
    balance: bigint,
    ideal: bigint,
    beta: bigint,
    delta: bigint,
  ): bigint {
    let threshold: bigint
    let feeMargin: bigint
    let fee = 0n

    if (balance < ideal) {
      threshold = (ideal * (ONE_36 - beta)) / ONE_36

      if (balance < threshold) {
        feeMargin = threshold - balance
        fee = (feeMargin * ONE_36) / ideal
        fee = (fee * delta) / ONE_36

        if (fee > CURVEMATH_MAX_36) {
          fee = CURVEMATH_MAX_36
        }

        fee = (fee * feeMargin) / ONE_36
      } else {
        fee = 0n
      }
    } else {
      threshold = (ideal * (beta + ONE_36)) / ONE_36

      if (balance > threshold) {
        feeMargin = balance - threshold
        fee = (feeMargin * ONE_36) / ideal
        fee = (fee * delta) / ONE_36

        if (fee > CURVEMATH_MAX_36) {
          fee = CURVEMATH_MAX_36
        }

        fee = (fee * feeMargin) / ONE_36
      } else {
        fee = 0n
      }
    }

    return fee
  }

  public calculateFee(
    globalLiquidity: bigint,
    balances: bigint[],
    beta: bigint,
    delta: bigint,
    weights: bigint[],
  ): bigint {
    let psi = 0n
    for (let i = 0; i < balances.length; i++) {
      const weight = weights[i]
      const balance = balances[i]
      invariant(weight && balance)
      const ideal = (globalLiquidity * weight) / ONE_36
      psi += this.calculateMicroFee(balance, ideal, beta, delta)
    }

    return psi
  }

  public viewNumeraireAmount(
    amount36: bigint,
    tokenDecimals: number,
    rate: bigint,
    fxOracleDecimals: number,
  ): bigint {
    // Solidity: _amount.mul(_rate).div(basefxOracleDecimals).divu(baseDecimals);

    return (
      (amount36 * rate * ONE_36 * ONE_36) /
      10n ** BigInt(fxOracleDecimals) /
      ONE_36 /
      ONE_36 /
      10n ** BigInt(tokenDecimals)
    )
  }

  public calculateTrade(
    inputAmount: bigint,
    inputIndex: number,
    outputIndex: number,
    isOriginSwap: boolean,
    direction: boolean,
  ): [bigint, bigint] {
    const poolData = this.getParsedFxPoolData(
      inputAmount,
      inputIndex,
      outputIndex,
      isOriginSwap,
      direction,
    )

    let newGlobalLiquidity = poolData.newGlobalLiquidity36

    const weights: bigint[] = [ONE_36 / 2n, ONE_36 / 2n] // 0.5 in 36 decimals

    const inputAmount36 = isOriginSwap
      ? -poolData.givenAmountInNumeraire36
      : poolData.givenAmountInNumeraire36

    let outputAmt = -inputAmount36

    const omega36 = this.calculateFee(
      poolData.oldGlobalLiquidity36,
      poolData.oldBalances36,
      poolData.beta36,
      poolData.delta36,
      weights,
    )

    invariant(poolData.oldBalances36[outputIndex])
    for (let i = 0; i < 32; i++) {
      const psi36 = this.calculateFee(
        newGlobalLiquidity,
        poolData.newBalances36,
        poolData.beta36,
        poolData.delta36,
        weights,
      )

      const prevAmount = outputAmt

      outputAmt =
        omega36 < psi36
          ? -(inputAmount36 + (omega36 - psi36))
          : -(inputAmount36 + (poolData.lambda36 * (omega36 - psi36)) / ONE_36)

      if (
        (outputAmt * ONE_36) / ONE_TO_THE_THIRTEEN_NUM_36 ===
        (prevAmount * ONE_36) / ONE_TO_THE_THIRTEEN_NUM_36
      ) {
        newGlobalLiquidity =
          poolData.oldGlobalLiquidity36 + inputAmount36 + outputAmt
        poolData.newBalances36[outputIndex] =
          poolData.oldBalances36[outputIndex] + outputAmt

        this.enforceHalts(
          poolData.oldGlobalLiquidity36,
          newGlobalLiquidity,
          poolData.oldBalances36,
          poolData.newBalances36,
          weights,
          poolData.alpha36,
        )
        this.enforceSwapInvariant(
          poolData.oldGlobalLiquidity36,
          omega36,
          newGlobalLiquidity,
          psi36,
        )

        return [outputAmt, newGlobalLiquidity]
      } else {
        newGlobalLiquidity =
          poolData.oldGlobalLiquidity36 + inputAmount36 + outputAmt
        poolData.newBalances36[outputIndex] =
          poolData.oldBalances36[outputIndex] + outputAmt
      }
    }

    throw new BalancerV2Error(this.poolId, 'CALCULATE_TRADE_DIDNT_CONVERGE')
  }

  public enforceSwapInvariant(
    oldGlobalLiquidity36: bigint,
    omega36: bigint,
    newGlobalLiquidity36: bigint,
    psi36: bigint,
  ): boolean {
    const nextUtil = newGlobalLiquidity36 - psi36
    const prevUtil = oldGlobalLiquidity36 - omega36
    const diff = nextUtil - prevUtil

    if (diff > 0n || diff >= CURVEMATH_MAX_DIFF_36) {
      return true
    }

    throw new BalancerV2Error(this.poolId, 'SWAP_INVARIANT_VIOLATIONS')
  }
  public enforceHalts(
    oldGlobalLiquidity: bigint,
    newGlobalLiquidity: bigint,
    oldBalances: bigint[],
    newBalances: bigint[],
    weights: bigint[],
    alpha36: bigint,
  ): boolean {
    invariant(
      weights.length === newBalances.length &&
        weights.length === oldBalances.length,
    )
    for (let i = 0; i < newBalances.length; i++) {
      const weight = weights[i]
      const newBalance = newBalances[i]
      const oldBalance = oldBalances[i]
      invariant(newBalance && oldBalance && weight)
      const newIdeal = (newGlobalLiquidity * weight) / ONE_36

      if (newBalance > newIdeal) {
        const upperAlpha = alpha36 + ONE_36
        const newHalt = (newIdeal * upperAlpha) / ONE_36

        if (newBalance > newHalt) {
          const oldHalt =
            (oldGlobalLiquidity * weight * upperAlpha) / (ONE_36 * ONE_36)

          if (oldBalance < oldHalt) {
            throw new BalancerV2Error(this.poolId, 'UPPER_HALT')
          }
          if (newBalance - newHalt > oldBalance - oldHalt) {
            throw new BalancerV2Error(this.poolId, 'UPPER_HALT')
          }
        }
      } else {
        const lowerAlpha = ONE_36 - alpha36
        const newHalt = (newIdeal * lowerAlpha) / ONE_36

        if (newBalance < newHalt) {
          const oldHalt =
            (oldGlobalLiquidity * weight * lowerAlpha) / (ONE_36 * ONE_36)

          if (oldBalance > oldHalt) {
            throw new BalancerV2Error(this.poolId, 'LOWER_HALT')
          }
          if (newHalt - newBalance > oldHalt - oldBalance) {
            throw new BalancerV2Error(this.poolId, 'LOWER_HALT')
          }
        }
      }
    }
    return true
  }

  public viewRawAmount(
    amount36: bigint,
    tokenDecimals: number,
    rate: bigint,
    fxOracleDecimals: number,
  ): bigint {
    return (
      (((amount36 * 10n ** BigInt(tokenDecimals)) / ONE_36) *
        10n ** BigInt(fxOracleDecimals) *
        ONE_36) /
      (rate * ONE_36)
    )
  }

  public createRPool(): BalV2FXRPool[] {
    const pools: BalV2FXRPool[] = []
    for (let i = 0; i < this.tokens.length; ++i)
      for (let j = i + 1; j < this.tokens.length; ++j)
        pools.push(
          new BalV2FXRPool(
            this,
            i,
            j,
            routeGasEstimates.BALANCER_V2_WEIGHTED_BUY,
            routeGasEstimates.BALANCER_V2_WEIGHTED_SELL,
          ),
        )
    return pools
  }
}
