import type { Address } from 'viem'
import SingleSideLiquidity from '../../error/SingleSideLiquidityError'
import { routeGasEstimates } from '../../router'
import type { InferConfigFromSchema } from '../../serializer/schema/PoolSchemaBuilder.js'
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from '../types'

/**
 * Token0 is the wHype, token1 is the stHype
 */
export class StHypeRPool extends BridgeUnlimited {
  constructor(cfg: InferConfigFromSchema<typeof BridgeUnlimited.schema.fields>)
  constructor(cfg: { address: Address; token0: RToken; token1: RToken })
  constructor(
    cfg:
      | InferConfigFromSchema<typeof BridgeUnlimited.schema.fields>
      | { address: Address; token0: RToken; token1: RToken },
  ) {
    const config: InferConfigFromSchema<typeof BridgeUnlimited.schema.fields> =
      'address' in cfg &&
      'token0' in cfg &&
      'token1' in cfg &&
      !('swapGasCostBuy' in cfg)
        ? {
            address: cfg.address,
            token0: cfg.token0,
            token1: cfg.token1,
            fee: 0,
            swapGasCostBuy: routeGasEstimates.STHYPE_DEPOSIT,
            swapGasCostSell: 0,
          }
        : (cfg as InferConfigFromSchema<typeof BridgeUnlimited.schema.fields>)
    super(config)
    this.reserve0 = -1n
    this.reserve1 = -1n
  }

  override calcOutByIn(
    amountIn: number,
    direction: boolean,
  ): { out: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }
    return super.calcOutByIn(amountIn, true)
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction) {
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )
    }
    return super.calcInByOut(amountOut, true)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
