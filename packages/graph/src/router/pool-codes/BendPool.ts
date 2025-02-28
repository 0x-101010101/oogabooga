import type { Address } from 'viem'
import {
  BridgeUnlimited,
  type MultiRoute,
  type RToken,
  type RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { routeGasEstimates } from '../gas-helpers/gas-helper-config.js'
import type { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class BendPoolCode extends PoolCode<BridgeUnlimited> {
  constructor(pool: BridgeUnlimited, liquidityProvider: LiquidityProviders) {
    super(pool, liquidityProvider, `${liquidityProvider}`)
  }

  static createRPool(
    vault: Address,
    baseToken: RToken,
    aToken: RToken,
  ): BridgeUnlimited {
    // With 0 fees
    return new BridgeUnlimited(
      vault,
      baseToken,
      aToken,
      0,
      routeGasEstimates.BEND_SUPPLY_BUY,
      routeGasEstimates.BEND_SUPPLY_SELL,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('Bend is not supported by RP1')
  }

  override getSwapCodeForRouteProcessor2(): string {
    throw new Error('Bend is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(13) // bend provider
      .address(this.pool.address) // vault
      .address(this.pool.token0.address)
      .address(to)
      .toString()
    return code
  }
}
