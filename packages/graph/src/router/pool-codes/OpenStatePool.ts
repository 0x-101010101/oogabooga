import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { OpenStateRPool } from '../../tines/osBGT'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

// OpenStateIBGTVault is only available on BERACHAIN chains
type OpenStateChainId =
  | typeof ChainId.BERACHAIN
  | typeof ChainId.BERACHAIN_BEPOLIA

export class OpenStatePoolCode extends PoolCode<
  OpenStateRPool,
  OpenStateChainId
> {
  constructor(pool: OpenStateRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].OpenStateIBGTVault,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].OpenStateIBGTVault,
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
      .uint8(23) // erc4626 pool
      .address(this.pool.address)
      .address(to)
      .uint8(_leg.tokenFrom.address === this.pool.token0.address ? 1 : 0)
      .toString()
    return code
  }
}
