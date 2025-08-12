import { ChainId } from '../../chain/index.js'
import type { HyperBrickRPool, MultiRoute, RouteLeg } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

type HyperBrickChainId = typeof ChainId.HYPER_EVM

export class HyperBrickPoolCode extends PoolCode<
  HyperBrickRPool,
  HyperBrickChainId
> {
  constructor(pool: HyperBrickRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBrick,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBrick,
    )
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('unsupported')
  }

  override getSwapCodeForRouteProcessor2(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(38)
      .address(this.pool.router)
      .address(leg.tokenTo.address)
      .address(to)
      .uint256(this.pool.binStep)
      .toString()
    return code
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(38)
      .address(this.pool.router)
      .address(leg.tokenTo.address)
      .address(to)
      .uint256(this.pool.binStep)
      .toString()
    return code
  }
}
