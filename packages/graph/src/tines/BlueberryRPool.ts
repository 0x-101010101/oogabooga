import type { Address } from 'viem'
import { ChainId } from '../chain/constants.js'
import { BBHLP_ADDRESS } from '../currency/token-addresses.js'
import LowLiquidityError from '../error/LowLiquidityError.js'
import LowSwapAmountError from '../error/LowSwapAmount.js'
import SingleSideLiquidity from '../error/SingleSideLiquidityError.js'
import { routeGasEstimates } from '../router/gas-helpers/gas-helper-config.js'
import { RPool } from './RPool.js'
import { PoolType, type RToken } from './types.js'

export class BlueberryRPool extends RPool {
  maxRedeemable: bigint
  minDeposit: bigint
  rate: number
  constructor(
    // router
    router: Address,
    // asset
    token0: RToken,
    // vault
    token1: RToken,
    // rate
    rate: number,
    maxRedeemable: bigint,
    minDeposit: bigint,
  ) {
    super(
      router,
      token0,
      token1,
      0,
      -1n, // reserves0
      -1n, // reserves1
      undefined,
      routeGasEstimates.BLUEBERRY_DEPOSIT, // swapCostBuy
      routeGasEstimates.BLUEBERRY_REDEEM, // swapCostSell,
    )
    this.maxRedeemable = maxRedeemable
    this.minDeposit = minDeposit
    this.rate = rate
  }

  override poolType(): PoolType {
    return PoolType.Blueberry
  }

  override uniqueID(): string {
    return `${this.address}-${this.token0.address}-${this.token1.address}`
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Blueberry pools only support token0->token1 direction',
      )
    }

    const scaler = 10 ** (this.token1.decimals - this.token0.decimals)
    if (
      this.token0.address !== BBHLP_ADDRESS[ChainId.HYPER_EVM] &&
      BigInt(Math.floor(amountIn * scaler)) < this.minDeposit
    ) {
      throw new LowSwapAmountError(
        this.uniqueID(),
        'Blueberry pool: Insufficient deposit amount',
      )
    }

    const out = amountIn * this.rate * scaler
    // redeem
    if (
      this.token0.address === BBHLP_ADDRESS[ChainId.HYPER_EVM] &&
      amountIn > this.maxRedeemable
    ) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'Blueberry pool: Insufficient reserves to redeem',
      )
    }

    return {
      out,
      gasSpent:
        this.token0.address === BBHLP_ADDRESS[ChainId.HYPER_EVM]
          ? this.swapGasCostSell
          : this.swapGasCostBuy,
    }
  }

  calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Blueberry pools only support token0->token1 direction',
      )
    }

    if (BigInt(Math.floor(amountOut)) > this.maxRedeemable) {
      throw new LowLiquidityError(
        this.uniqueID(),
        'Blueberry pool: Insufficient reserves to redeem',
      )
    }

    const scaler = 10 ** (this.token1.decimals - this.token0.decimals)

    const inp = amountOut / this.rate / scaler

    if (
      this.token0.address !== BBHLP_ADDRESS[ChainId.HYPER_EVM] &&
      BigInt(Math.floor(amountOut / this.rate)) < this.minDeposit
    ) {
      throw new LowSwapAmountError(
        this.uniqueID(),
        'Blueberry pool: Insufficient deposit amount',
      )
    }
    return {
      inp,
      gasSpent:
        this.token0.address === BBHLP_ADDRESS[ChainId.HYPER_EVM]
          ? this.swapGasCostSell
          : this.swapGasCostBuy,
    }
  }

  calcCurrentPriceWithoutFee(direction: boolean): number {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Blueberry pools only support token0->token1 direction',
      )
    }

    const scaler = 10 ** (this.token1.decimals - this.token0.decimals)
    return this.rate * scaler
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
