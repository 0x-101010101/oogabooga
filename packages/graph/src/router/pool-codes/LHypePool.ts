import { ChainId } from '../../chain'
import type { LHypeRPool, MultiRoute, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

type LhypeChainId = typeof ChainId.HYPER_EVM

export class LHypePoolCode extends PoolCode<LHypeRPool, LhypeChainId> {
  constructor(pool: LHypeRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LHype,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LHype,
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
      .uint8(40)
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }

  override getSwapCodeForRouteProcessor4(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(40)
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
