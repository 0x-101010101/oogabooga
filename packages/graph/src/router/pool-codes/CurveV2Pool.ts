import { getAddress, isAddressEqual } from 'viem'
import { ChainId } from '../../chain/index.js'
import type { MultiRoute, RouteLeg } from '../../tines'
import type { CurveV2RPool } from '../../tines/curve/CurveV2RPool.js'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/LiquidityProvider.js'
import { PoolCode } from './PoolCode'

// Curve TwoCrypto pools - available on multiple chains
type CurveV2ChainId = typeof ChainId.HYPER_EVM

export class CurveV2PoolCode extends PoolCode<CurveV2RPool, CurveV2ChainId> {
  constructor(pool: CurveV2RPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].CurveTwoCrypto,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].CurveTwoCrypto}`,
    )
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
    // For TwoCrypto pools, tokens are always at index 0 and 1
    const [fromIndex, toIndex] = isAddressEqual(
      getAddress(this.pool.token0.address),
      getAddress(leg.tokenFrom.address),
    )
      ? [0, 1]
      : [1, 0]

    return new HEXer()
      .uint8(33)
      .address(this.pool.address)
      .address(to)
      .uint256(BigInt(fromIndex))
      .uint256(BigInt(toIndex))
      .toString()
  }
}
