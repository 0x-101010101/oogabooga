import { type Address, isAddressEqual } from 'viem'
import { ChainId } from '../../chain'
import { WHYPE_ADDRESS } from '../../currency'
import type { MultiRoute, RouteLeg, ValantisRPool } from '../../tines'
import { HEXer } from '../HEXer'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class ValantisPoolCode extends PoolCode<ValantisRPool> {
  constructor(pool: ValantisRPool) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Valantis,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Valantis,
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
    const isBuy = isAddressEqual(
      _route.toToken.address as Address,
      WHYPE_ADDRESS[ChainId.HYPER_EVM],
    )

    const code = new HEXer()
      .uint8(29) // erc4626 pool
      .address(this.pool.address)
      .uint8(isBuy ? 1 : 0)
      .address(to)
      .address(_route.toToken.address)
      .toString()
    return code
  }
}
