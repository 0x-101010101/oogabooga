import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg, StHypeRPool } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

type STHypeChainId = typeof ChainId.HYPER_EVM

export class STHypePoolCode extends PoolCode<StHypeRPool, STHypeChainId> {
  constructor(pool: StHypeRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].STHype,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].STHype,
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
      .uint8(36)
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
