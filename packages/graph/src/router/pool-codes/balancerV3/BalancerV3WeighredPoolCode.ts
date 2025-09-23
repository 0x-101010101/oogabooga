import type { MultiRoute, RouteLeg } from '../../../tines'
import type { BalV3WeightedRPool } from '../../../tines/balv3/weighted-pool'
import { HEXer } from '../../HEXer'
import type { ChainLiquidityProviders } from '../../liquidity-providers'
import { PoolCode } from '../PoolCode'

export class BalancerV3WeightedPoolCode extends PoolCode {
  override pool: BalV3WeightedRPool

  constructor(
    pool: BalV3WeightedRPool,
    liquidityProvider: ChainLiquidityProviders,
    providerName?: string,
  ) {
    super(
      pool,
      liquidityProvider,
      `${providerName || liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
    this.pool = pool
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  // No longer used
  getSwapCodeForRouteProcessor(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    throw new Error('Unimplemented')
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    throw new Error('Curve is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(39)
      .address(this.pool.core.aggregatorRouter)
      .address(this.pool.core.vault)
      .address(this.pool.core.poolAddress)
      .address(leg.tokenTo.address)
      .address(to)
      .toString()
  }
}
