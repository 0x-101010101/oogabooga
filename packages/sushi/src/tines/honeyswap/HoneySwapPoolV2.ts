import type { Address } from 'viem'
import LowLiquidityError from '../../error/LowLiquidityError'
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from '../RPool'

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends BridgeUnlimited {
  public basketMode: boolean
  // Address is the factory, and is the same for all pools
  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    basketMode: boolean,
  ) {
    super(address, token0, token1, fee, 150_000)
    this.basketMode = basketMode
    this.reserve0 = reserve0
    this.reserve1 = -1n
  }

  updateAssetReserves(assetReserve: bigint): void {
    this.reserve0 = assetReserve
  }

  addAssetReserves(assetReserveDelta: bigint): boolean {
    if (this.reserve0 + assetReserveDelta < 0n) return false

    this.reserve0 += assetReserveDelta
    return true
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (direction && !this.basketMode) return super.calcInByOut(amountOut, true)
    if (direction && this.basketMode)
      return this.calcInByOutBasketMode(amountOut, true)

    // Check reserve
    if (this.hasInsufficientLiquidity(amountOut)) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `HS: InsufficientAssetReserves out:${amountOut} < res:${this.reserve0}`,
      )
    }

    return this.basketMode
      ? this.calcInByOutBasketMode(amountOut, false)
      : super.calcInByOut(amountOut, false)
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction && !this.basketMode) return super.calcOutByIn(amountIn, true)
    if (direction && this.basketMode)
      return this.calcOutByInBasketMode(amountIn, true)

    // Check reserve
    const res = this.basketMode
      ? this.calcOutByInBasketMode(amountIn, false)
      : super.calcOutByIn(amountIn, false)

    // Require to check output of calculation to estimate
    if (this.hasInsufficientLiquidity(res.out)) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `InsufficientAssetReserves in:${amountIn} < res:${this.reserve0}`,
      )
    }

    return res
  }

  override calcOutByInReal(amountIn: number, direction: boolean): number {
    const out = super.calcOutByIn(amountIn, direction).out
    return Math.floor(out) // rounding of output
  }

  // @ts-ignore
  // biome-ignore lint/correctness/noUnusedVariables: <explanation>
  private calcInByOutBasketMode(amountIn: number, direction: boolean) {
    return { inp: amountIn, gasSpent: this.swapGasCost }
  }

  // @ts-ignore
  // biome-ignore lint/correctness/noUnusedVariables: <explanation>
  private calcOutByInBasketMode(amountOut: number, direction: boolean) {
    return { out: amountOut, gasSpent: this.swapGasCost }
  }

  // Currently ensures that the reserve0 is greater than the amount
  private hasInsufficientLiquidity(amount: number): boolean {
    return this.reserve0 < BigInt(Math.round(amount)) * 10n
  }

  override poolType(): PoolType {
    return PoolType.Stablecoin
  }

  override uniqueID(): string {
    return `HSV2:${this.address}-${this.token0.address}-${this.token1.address}`
  }
}
