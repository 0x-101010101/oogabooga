import { getAddress, isAddressEqual } from 'viem'
import type { MultiRoute, PendleMarketRPool, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode'

export class PendleMarketPoolCode extends PoolCode<PendleMarketRPool> {
  constructor(pool: PendleMarketRPool) {
    super(
      pool,
      LiquidityProviders.PendlePtMarket,
      `${LiquidityProviders.PendlePtMarket}`,
    )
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
    throw 'Unimplemented'
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(21)
      .address(this.pool.address)
      .uint8(
        isAddressEqual(
          getAddress(this.pool.token0.address),
          getAddress(leg.tokenFrom.address),
        )
          ? 1
          : 0,
      )
      .address(to)
      .toString()
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return this.getSwapCodeForRouteProcessor2(leg, _route, to)
  }
}
