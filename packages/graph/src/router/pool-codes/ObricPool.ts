import { getAddress, isAddressEqual } from 'viem'
import type { MultiRoute, ObricRPool, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LiquidityProviders } from '../liquidity-providers'
import { PoolCode } from './PoolCode'

export class ObricPoolCode extends PoolCode<ObricRPool> {
  constructor(pool: ObricRPool) {
    super(
      pool,
      LiquidityProviders.Obric,
      `${LiquidityProviders.Obric} ${pool.fee}`,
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
    throw new Error('Unimplemented')
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(24)
      .address(this.pool.address)
      .address(leg.tokenTo.address)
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
