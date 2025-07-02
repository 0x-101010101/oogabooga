import { ChainId } from '../../chain/index.js'
import type { MarginalRPool } from '../../tines/MarginalPool.js'
import type { MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// Marginal is only available on BERACHAIN chains
type MarginalChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class MarginalPoolCode extends PoolCode<MarginalRPool, MarginalChainId> {
  constructor(pool: MarginalRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Marginal,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Marginal} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    return 'unsupported'
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(14) // marginal pool
      .address(this.pool.address)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .address(to)
      .toString()
    return code
  }
}
