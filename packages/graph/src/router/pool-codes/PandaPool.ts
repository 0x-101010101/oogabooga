import { ChainId } from '../../chain/index.js'
import type { MultiRoute, PandaRPool, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class PandaPoolCode extends PoolCode<PandaRPool> {
  constructor(pool: PandaRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].KodiakPanda,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].KodiakPanda} ${(pool?.buyFee || 0) * 100}|${(pool.sellFee || 0) * 100}%`,
    )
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
      .uint8(16) // panda pool
      .address(this.pool.address)
      .address(to)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .toString()
    return code
  }
}
