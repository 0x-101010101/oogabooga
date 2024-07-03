import type {
  BexCrocSwapRPool,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class BexCrocSwapPoolCode extends PoolCode<BexCrocSwapRPool> {
  constructor(pool: BexCrocSwapRPool, liquidityProvider: LiquidityProviders) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('BexCrocSwap is not supported by RP1')
  }

  override getSwapCodeForRouteProcessor2(): string {
    throw new Error('BexCrocSwap is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(10) // bex pool
      .address(this.pool.beraCrocMultiSwap)
      .uint256(this.pool.poolIdx)
      .bool(leg.tokenFrom.address === this.pool.token0.address)
      .address(leg.tokenTo.address)
      .address(to)
      .toString()
    return code
  }
}
