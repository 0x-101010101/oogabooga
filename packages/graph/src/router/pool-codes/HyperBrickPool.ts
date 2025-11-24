import type { ChainId } from '../../chain/index.js'
import type { HyperBrickRPool, MultiRoute, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import type { ChainLiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class HyperBrickPoolCode extends PoolCode<HyperBrickRPool, ChainId> {
  constructor(pool: HyperBrickRPool, provider: ChainLiquidityProviders) {
    super(pool, provider, provider)
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('unsupported')
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(38)
      .address(this.pool.router)
      .address(leg.tokenTo.address)
      .address(to)
      .uint256(this.pool.binStep)
      .toString()
    return code
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(38)
      .address(this.pool.router)
      .address(leg.tokenTo.address)
      .address(to)
      .uint256(this.pool.binStep)
      .toString()
    return code
  }
}
