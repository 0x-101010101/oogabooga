import type { Address } from 'viem'
import type {
  BoringVaultRPool,
  MultiRoute,
  RouteLeg,
} from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import type { ChainLiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'
export class BoringVaultPoolCode extends PoolCode<BoringVaultRPool> {
  usesDepositorContract: boolean
  interactionContract: Address
  constructor(
    pool: BoringVaultRPool,
    liquidityProvider: ChainLiquidityProviders,
    interactionContract: Address,
    usesDepositorContract: boolean,
  ) {
    super(
      pool,
      liquidityProvider,
      `${liquidityProvider} ${(pool?.fee || 0) * 100}%`,
    )
    this.usesDepositorContract = usesDepositorContract
    this.interactionContract = interactionContract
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
    let code: string
    if (this.usesDepositorContract) {
      code = new HEXer()
        .uint8(40)
        .address(this.interactionContract) // depositor contract
        .address(to)
        .toString()
    } else {
      code = new HEXer()
        .uint8(43) // BoringVault pool code in solidity
        .address(this.pool.token1.address) // vault
        .address(this.interactionContract) // teller contract (main entry point)
        .address(_leg.tokenTo.address) // token1
        .address(to) // recipient
        .toString()
    }

    return code
  }
}
