import type { Address } from 'viem'
import LowLiquidityError from '../../error/LowLiquidityError'
import { HoneySwapV2BridgeUnlimited } from '../HoneySwapV2BridgeUnlimited'
import { PoolType, type RToken } from '../RPool'

/**
 * Token0 is the asset, token1 is the honey
 */
export class HoneySwapRPoolV2 extends HoneySwapV2BridgeUnlimited {
  public readonly polFeeCollector: Address
  public readonly pythOracle: Address
  public readonly feeReciever: Address

  constructor(
    address: Address,
    token0: RToken,
    token1: RToken,
    fee: number,
    reserve0: bigint,
    basketMode: boolean,
    polFeeCollector: Address,
    pythOracle: Address,
    feeReciever: Address,
  ) {
    super(address, token0, token1, fee, basketMode, 150_000)
    this.polFeeCollector = polFeeCollector
    this.feeReciever = feeReciever
    this.pythOracle = pythOracle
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
    if (direction) return super.calcInByOut(amountOut, true)

    // Check reserve
    if (this.hasInsufficientLiquidity(amountOut)) {
      throw new LowLiquidityError(
        this.uniqueID(),
        `HS: InsufficientAssetReserves out:${amountOut} < res:${this.reserve0}`,
      )
    }

    return super.calcInByOut(amountOut, false)
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (direction) return super.calcOutByIn(amountIn, true)

    // Check reserve
    const res = super.calcOutByIn(amountIn, false)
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

  public getFeeReciever = (): Address => this.feeReciever
  public getPolFeeCollector = (): Address => this.polFeeCollector
  public getPythOracle = (): Address => this.pythOracle
}
