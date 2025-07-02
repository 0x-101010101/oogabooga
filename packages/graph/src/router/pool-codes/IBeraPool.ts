import { ChainId } from '../../chain/index.js'
import type { IBeraRPool, MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// IBera is only available on BERACHAIN chains
type IBeraChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class IBeraPoolCode extends PoolCode<IBeraRPool, IBeraChainId> {
  constructor(pool: IBeraRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].IBera,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].IBera,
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
    _leg: RouteLeg,
    _: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(22) // infrared pool
      .address(to)
      .address(this.pool.address)
      .toString()

    return code
  }
}
