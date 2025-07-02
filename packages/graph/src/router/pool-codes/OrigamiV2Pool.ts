import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { OrigamiV2RPool } from '../../tines/origamiv2/OrigamiV2RPool'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

// OrigamiIBGTVault is only available on BERACHAIN chains
type OrigamiV2ChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class OrigamiV2PoolCode extends PoolCode<
  OrigamiV2RPool,
  OrigamiV2ChainId
> {
  constructor(pool: OrigamiV2RPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].OrigamiIBGTVault,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].OrigamiIBGTVault,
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
      .uint8(19) // erc4626 pool
      .address(this.pool.address)
      .address(to)
      .toString()
    return code
  }
}
