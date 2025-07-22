import { zeroAddress } from 'viem'
import { ChainId } from '../../chain'
import type { MultiRoute, RouteLeg, WooFiRPool } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class WooFiPoolCode extends PoolCode<WooFiRPool> {
  constructor(pool: WooFiRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].WooFi,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].WooFi,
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
      .uint8(32) // WooFi pool code
      .address(this.pool.core.router)
      .address(_leg.tokenTo.address)
      .address(to)
      .address(zeroAddress) // TODO: replace with actual rebate address
      .toString()
    return code
  }
}
