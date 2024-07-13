import type { Address } from 'viem'
import {
  HoneySwapRPool,
  type MultiRoute,
  type RToken,
  type RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class HoneySwapPoolCode extends PoolCode<HoneySwapRPool> {
  constructor(pool: HoneySwapRPool, liquidityProvider: LiquidityProviders) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
  }

  static createRPool(
    factory: Address,
    asset: RToken,
    honey: RToken,
    fee: number,
  ): HoneySwapRPool {
    // With 0 fees
    return new HoneySwapRPool(factory, asset, honey, fee)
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
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(11) // honey swap vault(pool)
      .address(this.pool.address) // add honeyfactory
      .address(this.pool.token0.address)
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
