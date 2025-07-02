import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg, WeBeraRPool } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

// WeBera is only available on BERACHAIN chains
type WeBeraChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class WeBeraPoolCode extends PoolCode<WeBeraRPool, WeBeraChainId> {
  constructor(pool: WeBeraRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].WeBera,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].WeBera,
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
      .uint8(15) // webera pool
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
