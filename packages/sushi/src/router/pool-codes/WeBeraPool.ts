import type { MultiRoute, RouteLeg, WeBeraRPool } from '../../tines'
import { HEXer } from '../HEXer'
import { LiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class WeBeraPoolCode extends PoolCode<WeBeraRPool> {
  constructor(pool: WeBeraRPool) {
    super(pool, LiquidityProviders.WeBera, LiquidityProviders.WeBera)
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('unsupported')
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(15) // webera pool
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
