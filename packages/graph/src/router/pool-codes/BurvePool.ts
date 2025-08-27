import { ChainId } from '../../chain'
import type { BurveRPool, MultiRoute, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode'

export class BurvePoolCode extends PoolCode<
  BurveRPool,
  typeof ChainId.BERACHAIN
> {
  constructor(pool: BurveRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Burve,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Burve} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    return 'unsupported'
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(41) // burve pool
      .address(this.pool.multiPool.metadata.address)
      .address(leg.tokenTo.address)
      .address(to)
      .uint16(this.pool.cid)
      .toString()
    return code
  }
}
