import invariant from 'tiny-invariant'
import type { Address } from 'viem'
import { RPool } from './RPool.js'
import { type BridgeState, getStarGateFeesV04 } from './StarGateFeesV04.js'
import { PoolType, type RToken } from './types'
import { getBigInt } from './Utils.js'

export class BridgeStargateV04OneWay extends RPool {
  bridgeState: BridgeState
  whitelisted: boolean

  constructor(
    id: string, // some kind of bridge ID. Used for tines output
    token0: RToken, // from token
    token1: RToken, // to token
    bridgeState: BridgeState,
    whitelisted: boolean,
    swapGasCost = 150_000,
  ) {
    super(
      id as Address,
      token0,
      token1,
      Number.NaN,
      0n,
      0n,
      0,
      swapGasCost,
      swapGasCost,
    )
    this.bridgeState = bridgeState
    this.whitelisted = whitelisted
  }

  calcFeeAmount(amountIn: number) {
    const fees = getStarGateFeesV04(
      this.bridgeState,
      this.whitelisted,
      getBigInt(amountIn),
    )
    const feesTotal = fees.lpFee + fees.protocolFee + fees.eqFee - fees.eqReward
    return Number.parseInt(feesTotal.toString(), 10)
  }

  calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) throw new Error('Wrong way for BridgeStargateV04OneWay')
    const fees = getStarGateFeesV04(
      this.bridgeState,
      this.whitelisted,
      getBigInt(amountIn),
    )
    const maxAmount = Number.parseInt(
      (this.bridgeState.currentBalance - fees.lpFee + fees.eqReward).toString(),
      10,
    )
    if (amountIn > maxAmount)
      throw new Error('OutOfLiquidity BridgeStargateV04OneWay')
    const feesTotal = Number.parseInt(
      (fees.lpFee + fees.protocolFee + fees.eqFee - fees.eqReward).toString(),
      10,
    )
    const out = amountIn - feesTotal
    invariant(out >= 0, 'Error 336')
    return {
      out,
      gasSpent: direction ? this.swapGasCostBuy : this.swapGasCostSell,
    }
  }

  calcInByOut(): { inp: number; gasSpent: number } {
    throw new Error('calcInByOut for BridgeStargateV04OneWay')
  }

  calcCurrentPriceWithoutFee(_direction: boolean): number {
    return 1
  }

  override alwaysAppropriateForPricing() {
    return true
  }

  override poolType(): PoolType {
    return PoolType.Bridge
  }
}
