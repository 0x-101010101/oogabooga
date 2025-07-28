import type { ERC4626RPool, MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { ChainLiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class ERC4626PoolCode extends PoolCode<ERC4626RPool> {
  constructor(pool: ERC4626RPool, liquidityProvider: ChainLiquidityProviders) {
    super(pool, liquidityProvider, liquidityProvider)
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
      .uint8(19) // erc4626 pool
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
