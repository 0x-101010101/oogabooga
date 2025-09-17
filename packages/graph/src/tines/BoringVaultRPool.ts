import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { RPool } from './RPool.js'
import { PoolType, type RToken } from './types.js'

export class BoringVaultRPool extends RPool {
  quoteRate: number
  ONE_SHARE: number
  depositGasEstimate: number
  constructor(
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    // rate
    quoteRate: number,
    depositGasEstimate: number,
  ) {
    super(
      token0.address,
      token0,
      token1,
      0, // no fee on deposit
      -1n, // reserves0
      -1n, // reserves1
      undefined,
      depositGasEstimate,
    )
    this.depositGasEstimate = depositGasEstimate
    this.quoteRate = quoteRate
    this.ONE_SHARE = 10 ** token1.decimals // same as share token decimals
  }

  override poolType(): PoolType {
    return PoolType.BoringVault
  }

  override uniqueID(): string {
    return `${this.address}-${this.token1.address}`
  }

  private mulDivDown(a: bigint, b: bigint, denominator: bigint): bigint {
    if (denominator === 0n) {
      throw new Error('mulDiv: Division by zero')
    }
    return (a * b) / denominator
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BoringVault pools only support token0->token1 direction',
      )
    }

    const rateInQuote = this.quoteRate
    const out = this.mulDivDown(
      BigInt(Math.floor(amountIn)),
      BigInt(this.ONE_SHARE),
      BigInt(rateInQuote),
    )
    return {
      out: Number(out),
      gasSpent: this.swapGasCostBuy,
    }
  }

  // TODO: check maths
  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BoringVault pools only support token0->token1 direction',
      )
    }

    const inpBig = this.mulDivDown(
      BigInt(Math.floor(amountOut)),
      BigInt(this.quoteRate),
      BigInt(this.ONE_SHARE),
    )

    const inp = Number(inpBig)

    return {
      inp,
      gasSpent: this.swapGasCostBuy,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'BoringVault pools only support token0->token1 direction',
      )
    }

    // get rate of token0 to token1

    return this.quoteRate
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
