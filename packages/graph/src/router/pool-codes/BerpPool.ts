import { ChainId } from '../../chain/index.js'
import type { BerpRPool } from '../../tines/BerpRPool.js'
import type { MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// Berps is only available on BERACHAIN chains
type BerpChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class BerpPoolCode extends PoolCode<BerpRPool, BerpChainId> {
  constructor(pool: BerpRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Berps,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Berps}`,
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
