import { getAddress, isAddressEqual } from 'viem'
import { ChainId } from '../../chain'
import {
  type MultiRoute,
  type RouteLeg,
  ValantisKHypeRPool,
  type ValantisKHypeState,
  ValantisPoolType,
  type ValantisRPoolType,
  ValantisSTHypeRPool,
  type ValantisSTHypeState,
} from '../../tines'
import { HEXer } from '../HEXer'
import {
  type ChainLiquidityProviders,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
} from '../liquidity-providers'
import { PoolCode } from './PoolCode.js'

export class ValantisPoolCode extends PoolCode<ValantisRPoolType> {
  constructor(pool: ValantisRPoolType, provider: ChainLiquidityProviders) {
    super(pool, provider, provider)
  }

  static from(
    state: Omit<ValantisKHypeState, 'isRebaseTokenPool'> | ValantisSTHypeState,
  ) {
    switch (state.valantisPoolType) {
      case ValantisPoolType.kHype: {
        return new ValantisPoolCode(
          new ValantisKHypeRPool(state),
          LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].ValantisKhype,
        )
      }
      case ValantisPoolType.stHype: {
        return new ValantisPoolCode(
          new ValantisSTHypeRPool(state),
          LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].ValantisSThype,
        )
      }
      default:
        throw new Error('Unsupported Valantis pool Type')
    }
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
      getAddress(_leg.tokenTo.address),
      getAddress(this.pool.token1.address),
    )

    const code = new HEXer()
      .uint8(29) // erc4626 pool
      .address(this.pool.address)
      .uint8(isBuy ? 1 : 0)
      .address(to)
      .address(_leg.tokenTo.address)
      .toString()
    return code
  }
}
