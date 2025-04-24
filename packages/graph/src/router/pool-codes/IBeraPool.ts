import type { IBeraRPool, MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LiquidityProviders } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

export class IBeraPoolCode extends PoolCode<IBeraRPool> {
  constructor(pool: IBeraRPool) {
    super(pool, LiquidityProviders.IBera, LiquidityProviders.IBera)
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
      .bytes32(this.pool.address)
      .toString()

    return code
  }
}
