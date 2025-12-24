import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { PBERARPool } from '../../tines/pBera'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class PberaPoolCode extends PoolCode<PBERARPool> {
  constructor(pool: PBERARPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].pBERA,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].pBERA,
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
      .uint8(44)
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
