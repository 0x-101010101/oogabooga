import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines/index.js'
import type { SWBERARPool } from '../../tines/SWBeraPool.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

type SWBeraChainId = typeof ChainId.BERACHAIN

export class SWBeraPoolCode extends PoolCode<SWBERARPool, SWBeraChainId> {
  constructor(pool: SWBERARPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].sWBera,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].sWBera,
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
      .uint8(19) // erc4626 pool
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
