import type {
  BoringVaultRPool,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { ChainLiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class BoringVaultPoolCode extends PoolCode<BoringVaultRPool> {
  constructor(
    pool: BoringVaultRPool,
    liquidityProvider: ChainLiquidityProviders,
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
    throw new Error('unsupported')
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(43) // BoringVault pool code in solidity
      .address(this.pool.address) // vault
      .address(this.pool.interactionContract) // teller contract (main entry point)
      .address(_leg.tokenTo.address) // token1
      .address(to) // recipient
      .toString()
    return code
  }
}
