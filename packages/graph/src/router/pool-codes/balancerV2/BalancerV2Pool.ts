import type { ChainId } from '../../../chain/index.js'
import type {
  BalV2PoolCore,
  BalV2RPool,
  MultiRoute,
  RouteLeg,
} from '../../../tines'
import { HEXer } from '../../HEXer'
import type { ChainLiquidityProviders } from '../../liquidity-providers/index.js'
import { PoolCode } from '../PoolCode'

// BalancerV2 is only available on BERACHAIN chains
type BalancerV2ChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export abstract class BalancerV2PoolCode<
  T extends BalV2RPool<BalV2PoolCore>,
> extends PoolCode<T, BalancerV2ChainId> {
  constructor(
    pool: T,
    liquidityProvider: ChainLiquidityProviders<BalancerV2ChainId>,
  ) {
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
    return 'unsupported'
  }

  override getSwapCodeForRouteProcessor2(): string {
    throw new Error('BalancerV2 is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(9) // balancer pool
      .address(this.pool.core.vault)
      .bytes32(this.pool.core.poolId)
      .address(leg.tokenTo.address)
      .address(to)
      .toString()

    return code
  }
}
