import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { KhypeRPool } from '../../tines/kHype/kHypeRPool.js'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

type KhypeChainId = typeof ChainId.HYPER_EVM

export class KHypePoolCode extends PoolCode<KhypeRPool, KhypeChainId> {
  constructor(pool: KhypeRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Khype,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Khype,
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
      .uint8(35)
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
      .uint8(35)
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
