import { getAddress, isAddressEqual } from 'viem'
import { ChainId } from '../../chain/index.js'
import type { MultiRoute, PendleMarketRPool, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode'

// PendlePtMarket is only available on BERACHAIN chains
type PendleMarketChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class PendleMarketPoolCode extends PoolCode<
  PendleMarketRPool,
  PendleMarketChainId
> {
  constructor(pool: PendleMarketRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].PendlePtMarket,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].PendlePtMarket}`,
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
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(21)
      .address(this.pool.address)
      .uint8(
        isAddressEqual(
          getAddress(this.pool.token0.address),
          getAddress(leg.tokenFrom.address),
        )
          ? 1
          : 0,
      )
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
