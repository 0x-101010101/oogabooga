import type { Address } from 'viem'
import LowLiquidityError from '../error/LowLiquidityError.js'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { PoolType, RPool, type RToken } from './RPool.js'

const TYPICAL_SWAP_GAS_COST = 100_000 // todo change me

export class BerpRPool extends RPool {
  availableToMint: bigint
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
    super(address, token0, token1, 0, 0n, 0n, undefined, TYPICAL_SWAP_GAS_COST)

    this.availableToMint = availableToMint
    this.shareToAssetsPrice = shareToAssetsPrice
  }

  override updateReserves(_reserve0: bigint, _reserve1: bigint) {
    throw new Error('Method not implemented.')
  }

  updateAvailableToMint(avalableToMint: bigint) {
    this.availableToMint = avalableToMint
  }

  updateShareToAssetsPrice(shareToAssetsPrice: bigint) {
    this.shareToAssetsPrice = shareToAssetsPrice
  }

  override poolType(): PoolType {
    return PoolType.Vault4626
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    const sampleAmount = 10
    const out = this.calcOutByIn(sampleAmount, direction).out

    return out / sampleAmount
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    const avalableToMintInNumber = Number(this.availableToMint)

    if (amountIn > avalableToMintInNumber * 0.8)
      throw new LowLiquidityError(
        this.uniqueID(),
        'Insufficient reserves to mint',
      )

    // x * y / denominator
    // assets.mulDiv(PRECISION, shareToAssetsPrice
    const precision = 10n ** 18n
    const amountInBigInt = BigInt(BigInt(amountIn) * precision)
    const value = (amountInBigInt * precision) / this.shareToAssetsPrice
    return Number.parseInt((value / precision).toString())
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

    const avalableToMintInNumber = Number(this.availableToMint)
    const shareToAssetsPrice = Number(this.shareToAssetsPrice)

    if (amountIn > avalableToMintInNumber * 0.8)
      throw new LowLiquidityError(
        this.uniqueID(),
        'Insufficient reserves to mint',
      )

    const amountOut = (amountIn * 10 ** 18) / shareToAssetsPrice

    return {
      out: amountOut,
      gasSpent: this.swapGasCost,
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

    const avalableToMintInNumber = Number(this.availableToMint)
    const shareToAssetsPrice = Number(this.shareToAssetsPrice)

    const amountIn = (amountOut * shareToAssetsPrice) / 10 ** 18

    if (amountIn > avalableToMintInNumber * 0.8)
      throw new LowLiquidityError(
        this.uniqueID(),
        'Insufficient reserves to mint',
      )

    return {
      inp: amountIn,
      gasSpent: this.swapGasCost,
    }
  }

  override uniqueID(): string {
    return `berp-${this.address}`
  }
}
