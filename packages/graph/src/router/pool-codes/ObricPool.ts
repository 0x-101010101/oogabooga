import { getAddress, isAddressEqual } from 'viem'
import { ChainId } from '../../chain/index.js'
import type { MultiRoute, ObricRPool, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode'

// Obric is only available on BERACHAIN chains
type ObricChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class ObricPoolCode extends PoolCode<ObricRPool, ObricChainId> {
  constructor(pool: ObricRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Obric,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Obric} ${pool.fee}`,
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
    throw new Error('Unimplemented')
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    return new HEXer()
      .uint8(24)
      .address(this.pool.address)
      .address(leg.tokenTo.address)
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
