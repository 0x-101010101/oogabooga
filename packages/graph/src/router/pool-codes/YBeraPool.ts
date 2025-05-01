import type { MultiRoute, RouteLeg, YBERAPool } from '../../tines'
import { HEXer } from '../HEXer'
import { LiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class YBeraPoolCode extends PoolCode<YBERAPool> {
  constructor(pool: YBERAPool) {
    super(pool, LiquidityProviders.YBera, LiquidityProviders.YBera)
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
      .uint8(19) // erc4626 pool
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
