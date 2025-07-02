import { ChainId } from '../../chain/index.js'
import type {
  BeradromeRedeemRPool,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// Beradrome is only available on BERACHAIN
type BeradromeChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class BeradromeRedeemPoolCode extends PoolCode<
  BeradromeRedeemRPool,
  BeradromeChainId
> {
  constructor(pool: BeradromeRedeemRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Beradrome,
      `Beradrome Redeem`,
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
    const code = new HEXer()
      .uint8(8) // RedeemBeradrome
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    route: MultiRoute,
    to: string,
  ): string {
    return this.getSwapCodeForRouteProcessor2(leg, route, to)
  }
}
