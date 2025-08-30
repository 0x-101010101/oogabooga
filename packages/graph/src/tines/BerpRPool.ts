import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { RPool, type RToken } from './RPool.js'
import { PoolType } from './types'

export class BerpRPool extends RPool {
  shareToAssetsPrice: bigint

  constructor(
    address: Address,
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    availableToMint: bigint,
    shareToAssetsPrice: bigint,
  ) {
    super(
      address,
      token0,
      token1,
      0,
      0n,
      availableToMint, // becomes reserve1
      undefined,
      routeGasEstimates.BERP_DEPOSIT,
      routeGasEstimates.BERP_DEPOSIT,
    )

    this.shareToAssetsPrice = shareToAssetsPrice
  }

  override updateReserves(_reserve0: bigint, _reserve1: bigint) {
    throw new Error('Method not implemented.')
  }

  updateAvailableToMint(availableToMint: bigint) {
    this.reserve1 = availableToMint
  }

  updateShareToAssetsPrice(shareToAssetsPrice: bigint) {
    this.shareToAssetsPrice = shareToAssetsPrice
  }

  override poolType(): PoolType {
    return PoolType.Vault4626
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (direction) {
      return 1e18 / Number(this.shareToAssetsPrice)
    } else {
      // -1 means that the other side is not supported
      return -1
    }
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    if (amountIn > Number(this.reserve1) * 0.8)
      throw new LowLiquidityError(
        this.uniqueID(),
        'Insufficient reserves to mint',
      )

    // x * y / denominator
    // assets.mulDiv(PRECISION, shareToAssetsPrice
    const precision = 10n ** 18n
    const amountInBigInt = BigInt(amountIn) * precision
    const value = (amountInBigInt * precision) / this.shareToAssetsPrice
    return Number(value / precision)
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

    if (amountIn > Number(this.reserve1) * 0.8)
      throw new LowLiquidityError(
        this.uniqueID(),
        'Insufficient reserves to mint',
      )

    const out = (amountIn * 10 ** 18) / Number(this.shareToAssetsPrice)

    return {
      out,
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

    const amountIn = (amountOut * Number(this.shareToAssetsPrice)) / 10 ** 18

    if (amountIn > Number(this.reserve1) * 0.8)
      throw new LowLiquidityError(
        this.uniqueID(),
        'Insufficient reserves to mint',
      )

    return {
      inp: amountIn,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  override uniqueID(): string {
    return `berp-${this.address}`
  }

  override alwaysAppropriateForPricing() {
    return true
  }
}
