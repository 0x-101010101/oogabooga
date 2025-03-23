import type { MultiRoute, RouteLeg } from '../../tines'
import type { OrigamiV2RPool } from '../../tines/origamiv2/OrigamiV2RPool'
import { HEXer } from '../HEXer'
import { LiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class OrigamiV2PoolCode extends PoolCode<OrigamiV2RPool> {
  constructor(pool: OrigamiV2RPool) {
    super(
      pool,
      LiquidityProviders.OrigamiIBGTVault,
      LiquidityProviders.OrigamiIBGTVault,
    )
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
