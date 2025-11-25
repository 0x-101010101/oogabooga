import invariant from 'tiny-invariant'

import { type Address, isAddressEqual } from 'viem'
import { ChainId } from '../../chain'
import { NABLA_PORTAL_ADDRESS, type NablaSupportedChainIds } from '../../config'
import { NablaCurve } from './NablaCurve'
import { NablaError } from './NablaError'
import { NablaRPool } from './NablaRPool'
import type { NablaPoolState } from './types'

// Oracle precision scaling factor (2^96)
export const PRICE_SCALING_FACTOR = BigInt(1e12)
export const FEE_PRECISION = BigInt(1e6)
export const FAILURE_THRESHOLD_PRECISION = BigInt(1e4)

export const FAILURE_THRESHOLD_PERCENTAGE_ADAPTER: Record<
  NablaSupportedChainIds,
  bigint
> = {
  [ChainId.BERACHAIN]: 50n,
  [ChainId.HYPER_EVM]: 150n,
  [ChainId.MONAD]: 150n,
}

export class NablaPoolCore {
  router: Address
  portal: Address
  currentFlow: number[]
  poolStates: Omit<NablaPoolState, 'router' | 'oraclePricePublishTime'>[]
  private chainId: NablaSupportedChainIds | null = null
  swapGasCost: number

  constructor(
    portal: Address,
    router: Address,
    nablaPoolStates: Omit<
      NablaPoolState,
      'router' | 'oraclePricePublishTime'
    >[],
    swapGasCost: number,
  ) {
    this.poolStates = nablaPoolStates
    this.router = router
    this.portal = portal
    this.swapGasCost = swapGasCost

    Object.entries(NABLA_PORTAL_ADDRESS).forEach(([chainId, address]) => {
      if (isAddressEqual(this.portal, address)) {
        this.chainId = Number(chainId) as NablaSupportedChainIds
      }
    })

    invariant(
      this.chainId,
      'NablaPoolCore: unsupported portal address provided',
    )

    this.currentFlow = this.poolStates.map(() => 0)
  }

  applyReserveChange(index: number, diff: number) {
    invariant(
      this.currentFlow[index] !== undefined,
      'BalV2PoolCore.applyReserveChange: invalid index',
    )
    this.currentFlow[index] += diff
  }

  applyReserveDelta(index: number, delta: bigint) {
    invariant(
      index < this.poolStates.length,
      'BalV2PoolCore.applyReserveDelta: invalid index',
    )

    this.poolStates[index]!.reserve += delta
  }

  cleanTmpData() {
    this.currentFlow = this.poolStates.map(() => 0)
  }

  createRPool(): NablaRPool[] {
    const nablaRPools: NablaRPool[] = []

    for (let i = 0; i < this.poolStates.length; ++i) {
      for (let j = 0; j < this.poolStates.length; ++j) {
        if (i === j) continue

        nablaRPools.push(
          new NablaRPool(
            this,
            i,
            j,
            this.poolStates[i]!.pool,
            this.swapGasCost,
          ),
        )
      }
    }

    return nablaRPools
  }

  calcOutByIn(amountIn: number, index0: number, index1: number) {
    invariant(this.poolStates[index0])
    invariant(this.poolStates[index1])
    invariant(this.currentFlow[index0] !== undefined)
    invariant(this.currentFlow[index1] !== undefined)

    if (
      !this.poolStates[index0].oraclePrice ||
      !this.poolStates[index0].oraclePrice
    ) {
      throw new NablaError(
        this.router,
        'Pool missing required price or fee data',
      )
    }

    // intiaize by direction
    const tokenIn = this.poolStates[index0].asset
    const tokenOut = this.poolStates[index1].asset
    const curveIn = new NablaCurve(
      this.poolStates[index0].curveBeta,
      this.poolStates[index0].curveC,
    )
    const curveOut = new NablaCurve(
      this.poolStates[index1].curveBeta,
      this.poolStates[index1].curveC,
    )
    const reserveIn =
      this.poolStates[index0].reserve + BigInt(this.currentFlow[index0])
    const reserveOut =
      this.poolStates[index1].reserve + BigInt(this.currentFlow[index1])
    const totalLiabilitiesIn = this.poolStates[index0].totalLiabilities
    const totalLiabilitiesOut = this.poolStates[index1].totalLiabilities
    const reserveWithSlippageIn =
      this.poolStates[index0].reserveWithSlippage +
      BigInt(this.currentFlow[index0])
    const reserveWithSlippageOut =
      this.poolStates[index1].reserveWithSlippage +
      BigInt(this.currentFlow[index1])
    const fee = this.poolStates[index0].fee
    const lpFee = this.poolStates[index1].lpFee
    const price =
      (this.poolStates[index0].oraclePrice * PRICE_SCALING_FACTOR) /
      this.poolStates[index1].oraclePrice

    // COMPUTE
    // ADJUST FOR IN TOKEN POOL IMBALANCE
    const effectiveAmountIn = curveIn.inverseHorizontal(
      reserveIn,
      totalLiabilitiesIn,
      reserveWithSlippageIn + BigInt(amountIn),
      BigInt(tokenIn.decimals),
    )
    const enforcedRestrictionMaxCoverageRatio =
      (this.poolStates[index0].maxCoverageRatioForSwapIn *
        (FAILURE_THRESHOLD_PRECISION -
          FAILURE_THRESHOLD_PERCENTAGE_ADAPTER[this.chainId!])) /
      FAILURE_THRESHOLD_PRECISION
    if (
      effectiveAmountIn +
        BigInt(this.currentFlow[index0]) +
        this.poolStates[index0].reserve >
      (enforcedRestrictionMaxCoverageRatio *
        this.poolStates[index0].totalLiabilities) /
        100n
    ) {
      throw new NablaError(this.router, 'Exceeds max coverage ration')
    }

    // AMOUNT OUT BEFORE FEES AND OUT TOKEN POOL IMBALANCE
    let scalingFactor
    if (tokenIn.decimals > tokenOut.decimals) {
      scalingFactor =
        PRICE_SCALING_FACTOR *
        BigInt(10 ** (tokenIn.decimals - tokenOut.decimals))
    } else {
      scalingFactor =
        PRICE_SCALING_FACTOR /
        BigInt(10 ** (tokenOut.decimals - tokenIn.decimals))
    }

    const rawAmountOut = (effectiveAmountIn * price) / scalingFactor

    // COMPUTE FEES
    const feeAmount = (rawAmountOut * BigInt(fee)) / FEE_PRECISION
    const maxLpFee = (rawAmountOut * BigInt(lpFee)) / FEE_PRECISION

    // ADJUST FOR OUT TOKEN POOL IMBALANCE

    // COMPUTE ACTUAL LP FEE
    const reducedReserveOut = reserveOut - rawAmountOut + feeAmount

    let actualLpFeeAmount = curveOut.inverseDiagonal(
      reducedReserveOut,
      totalLiabilitiesOut,
      reserveWithSlippageOut,
      BigInt(tokenOut.decimals),
    )
    actualLpFeeAmount =
      actualLpFeeAmount > maxLpFee ? maxLpFee : actualLpFeeAmount

    // COMPUTE ACTUAL REDUCED RESERVE AND TOTAL LIABILITIES
    const actualReducedReserveOut = reducedReserveOut + actualLpFeeAmount
    const actualTotalLiabilitiesOut = totalLiabilitiesOut + actualLpFeeAmount

    // COMPUTE EFFECTIVE RESERVE WITH SLIPPAGE AFTER AMOUNT OUT
    let reserveWithSlippageAfterAmountOut = curveOut.psi(
      actualReducedReserveOut,
      actualTotalLiabilitiesOut,
      BigInt(tokenOut.decimals),
    )

    // COMPUTE ACTUAL AMOUNT OUT
    if (reserveWithSlippageAfterAmountOut > reserveWithSlippageOut) {
      reserveWithSlippageAfterAmountOut = reserveWithSlippageOut
    }
    // 0.5% of total liabilities - dynamic based on chain
    const minReserveWithSlippageAfterAmountOut =
      (FAILURE_THRESHOLD_PERCENTAGE_ADAPTER[this.chainId!] *
        totalLiabilitiesOut) /
      FAILURE_THRESHOLD_PRECISION

    if (
      reserveWithSlippageAfterAmountOut <= minReserveWithSlippageAfterAmountOut
    ) {
      throw new NablaError(this.router, 'Exceeds min coverage ratio')
    }

    return Number(reserveWithSlippageOut - reserveWithSlippageAfterAmountOut)
  }

  calcCurrentPriceWithoutFee(index0: number, index1: number) {
    invariant(this.poolStates[index0])
    invariant(this.poolStates[index1])
    invariant(this.currentFlow[index0] !== undefined)
    invariant(this.currentFlow[index1] !== undefined)

    if (
      !this.poolStates[index0].oraclePrice ||
      !this.poolStates[index0].oraclePrice
    ) {
      throw new NablaError(
        this.router,
        'Pool missing required price or fee data',
      )
    }

    // intiaize by direction
    const tokenIn = this.poolStates[index0].asset
    const tokenOut = this.poolStates[index1].asset
    const curveIn = new NablaCurve(
      this.poolStates[index0].curveBeta,
      this.poolStates[index0].curveC,
    )
    const curveOut = new NablaCurve(
      this.poolStates[index1].curveBeta,
      this.poolStates[index1].curveC,
    )
    const reserveIn =
      this.poolStates[index0].reserve + BigInt(this.currentFlow[index0])
    const reserveOut =
      this.poolStates[index1].reserve + BigInt(this.currentFlow[index1])
    const totalLiabilitiesIn = this.poolStates[index0].totalLiabilities
    const totalLiabilitiesOut = this.poolStates[index1].totalLiabilities
    const reserveWithSlippageIn =
      this.poolStates[index0].reserveWithSlippage +
      BigInt(this.currentFlow[index0])
    const reserveWithSlippageOut =
      this.poolStates[index1].reserveWithSlippage +
      BigInt(this.currentFlow[index1])
    const price =
      (this.poolStates[index0].oraclePrice * PRICE_SCALING_FACTOR) /
      this.poolStates[index1].oraclePrice

    // COMPUTE
    // ADJUST FOR IN TOKEN POOL IMBALANCE

    const amountIn = reserveIn / 100n

    const effectiveAmountIn = curveIn.inverseHorizontal(
      reserveIn,
      totalLiabilitiesIn,
      reserveWithSlippageIn + BigInt(amountIn),
      BigInt(tokenIn.decimals),
    )
    // AMOUNT OUT BEFORE FEES AND OUT TOKEN POOL IMBALANCE
    let scalingFactor
    if (tokenIn.decimals > tokenOut.decimals) {
      scalingFactor =
        PRICE_SCALING_FACTOR *
        BigInt(10 ** (tokenIn.decimals - tokenOut.decimals))
    } else {
      scalingFactor =
        PRICE_SCALING_FACTOR /
        BigInt(10 ** (tokenOut.decimals - tokenIn.decimals))
    }

    const rawAmountOut = (effectiveAmountIn * price) / scalingFactor

    // ADJUST FOR OUT TOKEN POOL IMBALANCE

    // COMPUTE ACTUAL LP FEE
    const reducedReserveOut = reserveOut - rawAmountOut

    // COMPUTE ACTUAL REDUCED RESERVE AND TOTAL LIABILITIES
    const actualReducedReserveOut = reducedReserveOut
    const actualTotalLiabilitiesOut = totalLiabilitiesOut

    // COMPUTE EFFECTIVE RESERVE WITH SLIPPAGE AFTER AMOUNT OUT
    let reserveWithSlippageAfterAmountOut = curveOut.psi(
      actualReducedReserveOut,
      actualTotalLiabilitiesOut,
      BigInt(tokenOut.decimals),
    )

    // COMPUTE ACTUAL AMOUNT OUT
    if (reserveWithSlippageAfterAmountOut > reserveWithSlippageOut) {
      reserveWithSlippageAfterAmountOut = reserveWithSlippageOut
    }

    return (
      Number(reserveWithSlippageOut - reserveWithSlippageAfterAmountOut) /
      Number(amountIn)
    )
  }
}
