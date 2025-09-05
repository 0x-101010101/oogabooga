import { ChainId } from '../../chain/constants.js'
import type { BlueberryRPool, MultiRoute, RouteLeg } from '../../tines/index.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/LiquidityProvider.js'
import { PoolCode } from './PoolCode.js'

export class BlueberryPoolCode extends PoolCode<BlueberryRPool> {
  constructor(pool: BlueberryRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Blueberry,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Blueberry} ${(pool?.fee || 0) * 100}%`,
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
      .uint8(42) // blueberry pool code in solidity
      .address(this.pool.address) // router
      .address(to)
      .toString()
    return code
  }
}
