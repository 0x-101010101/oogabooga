import { ChainId } from '../../chain/index.js'
import type {
  BexCrocSwapRPool,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// Bex is only available on BERACHAIN chains
type BexChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class BexCrocSwapPoolCode extends PoolCode<
  BexCrocSwapRPool,
  BexChainId
> {
  constructor(pool: BexCrocSwapRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Bex,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Bex} ${(pool?.fee || 0) * 100}%`,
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
