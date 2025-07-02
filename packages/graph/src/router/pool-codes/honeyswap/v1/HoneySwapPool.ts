import { ChainId } from '../../../../chain/index.js'
import type {
  HoneySwapRPool,
  MultiRoute,
  RouteLeg,
} from '../../../../tines/index.js'
import { HEXer } from '../../../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../../../liquidity-providers/index.js'
import { PoolCode } from '../../PoolCode.js'

// HoneySwap is only available on BERACHAIN chains
type HoneySwapChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class HoneySwapPoolCode extends PoolCode<
  HoneySwapRPool,
  HoneySwapChainId
> {
  constructor(pool: HoneySwapRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].HoneySwap,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].HoneySwap} ${(pool?.fee || 0) * 100}%`,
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
