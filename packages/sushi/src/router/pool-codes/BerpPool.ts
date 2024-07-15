import type { BerpRPool } from '../../tines/BerpRPool.js'
import type { MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class BerpPoolCode extends PoolCode<BerpRPool> {
  constructor(pool: BerpRPool, liquidityProvider: LiquidityProviders) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(12)
      .address(this.pool.address)
      .address(to)
      .toString()
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(12)
      .address(this.pool.address)
      .address(to)
      .toString()
  }
}
