import { getAddress, isAddressEqual } from 'viem'
import type { CurveStableSupportedChainIds } from '../../config/curveStable.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { CurveStableRPool } from '../../tines/curve/CurveStableRPool'
import { HEXer } from '../HEXer'
import type { ChainLiquidityProviders } from '../liquidity-providers/LiquidityProvider.js'
import { PoolCode } from './PoolCode'

export class CurveStablePoolCode extends PoolCode<
  CurveStableRPool,
  CurveStableSupportedChainIds
> {
  constructor(
    pool: CurveStableRPool,
    liquidityProvider: ChainLiquidityProviders<CurveStableSupportedChainIds>,
  ) {
    super(pool, liquidityProvider, liquidityProvider)
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  // No longer used
  getSwapCodeForRouteProcessor(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    throw new Error('Unimplemented')
  }

  override getSwapCodeForRouteProcessor2(
    _leg: RouteLeg,
    _route: MultiRoute,
    _to: string,
  ): string {
    throw new Error('Curve is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const [fromIndex, toIndex] = isAddressEqual(
      getAddress(this.pool.token0.address),
      getAddress(leg.tokenFrom.address),
    )
      ? [this.pool.index0, this.pool.index1]
      : [this.pool.index1, this.pool.index0]

    return new HEXer()
      .uint8(31)
      .address(this.pool.address)
      .address(to)

      .int128(BigInt(fromIndex))
      .int128(BigInt(toIndex))
      .toString()
  }
}
