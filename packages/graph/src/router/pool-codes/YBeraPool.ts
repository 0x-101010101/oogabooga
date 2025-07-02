import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg, YBERAPool } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

// YBera is only available on BERACHAIN chains
type YBeraChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class YBeraPoolCode extends PoolCode<YBERAPool, YBeraChainId> {
  constructor(pool: YBERAPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].YBera,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].YBera,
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
