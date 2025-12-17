import type { Address } from 'viem'
import SingleSideLiquidity from '../../error/SingleSideLiquidityError'
import { routeGasEstimates } from '../../router'
import type { InferConfigFromSchema } from '../../serializer/schema/PoolSchemaBuilder.js'
import { BridgeUnlimited } from '../BridgeBidirectionalUnlimited'
import { PoolType, type RToken } from '../types'

/**
 * Token0 is the wbera, token1 is the pBera
 */
export class PBERARPool extends BridgeUnlimited {
  constructor(cfg: InferConfigFromSchema<typeof BridgeUnlimited.schema.fields>)
  constructor(cfg: { stacker: Address; token0: RToken; token1: RToken })
  constructor(
    cfg:
      | InferConfigFromSchema<typeof BridgeUnlimited.schema.fields>
      | { stacker: Address; token0: RToken; token1: RToken },
  ) {
    const config: InferConfigFromSchema<typeof BridgeUnlimited.schema.fields> =
      'stacker' in cfg &&
      'token0' in cfg &&
      'token1' in cfg &&
      !('swapGasCostBuy' in cfg)
        ? {
            address: cfg.stacker,
            token0: cfg.token0,
            token1: cfg.token1,
            fee: 0,
            swapGasCostBuy: routeGasEstimates.PBERA_DEPOSIT,
            swapGasCostSell: routeGasEstimates.PBERA_DEPOSIT,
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
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    return super.calcOutByIn(amountIn, direction)
  }

  override calcInByOut(
    amountOut: number,
    direction: boolean,
  ): { inp: number; gasSpent: number } {
    if (!direction)
      throw new SingleSideLiquidity(
        this.uniqueID(),
        'Only support deposit direction',
      )

    return super.calcInByOut(amountOut, direction)
  }

  override poolType(): PoolType {
    return PoolType.Wrap
  }

  override uniqueID(): string {
    return `PBERA:${this.address}`
  }

  override alwaysAppropriateForPricing(): boolean {
    return true
  }
}
