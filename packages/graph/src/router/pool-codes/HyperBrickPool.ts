import type { ChainId } from '../../chain/index.js'
import type { HyperBrickRPool, MultiRoute, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import type { ChainLiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class HyperBrickPoolCode extends PoolCode<HyperBrickRPool, ChainId> {
  public readonly version: number
  constructor(
    pool: HyperBrickRPool,
    provider: ChainLiquidityProviders,
    version: number,
  ) {
    super(pool, provider, provider)
    this.version = version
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
      .uint8(this.version)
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
      .uint8(this.version)
      .toString()
    return code
  }
}
