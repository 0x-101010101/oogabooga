import type { Address } from 'viem'
import { ChainId } from '../../chain/index.js'
import {
  BridgeUnlimited,
  type MultiRoute,
  type RouteLeg,
  type RToken,
} from '../../tines/index.js'
import { routeGasEstimates } from '../gas-helpers/gas-helper-config.js'
import { HEXer } from '../HEXer.js'
import { LIQUIDITY_PROVIDERS_BY_CHAIN } from '../liquidity-providers/index.js'
import { PoolCode } from './PoolCode.js'

// Bend is only available on BERACHAIN chains
type BendChainId = typeof ChainId.BERACHAIN | typeof ChainId.BERACHAIN_BEPOLIA

export class BendPoolCode extends PoolCode<BridgeUnlimited, BendChainId> {
  constructor(pool: BridgeUnlimited) {
    super(
      pool,
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Bend,
      `${LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Bend}`,
    )
  }

  static createRPool(
    vault: Address,
    baseToken: RToken,
    aToken: RToken,
  ): BridgeUnlimited {
    // With 0 fees
    return new BridgeUnlimited({
      address: vault,
      token0: baseToken,
      token1: aToken,
      fee: 0,
      swapGasCostBuy: routeGasEstimates.BEND_SUPPLY_BUY,
      swapGasCostSell: routeGasEstimates.BEND_SUPPLY_SELL,
    })
  }

  override getStartPoint(): string {
    return PoolCode.RouteProcessorAddress
  }

  getSwapCodeForRouteProcessor(): string {
    throw new Error('Bend is not supported by RP1')
  }

  override getSwapCodeForRouteProcessor2(): string {
    throw new Error('Bend is not supported by RP2')
  }

  override getSwapCodeForRouteProcessor4(
    _leg: RouteLeg,
    _route: MultiRoute,
    to: string,
  ): string {
    const code = new HEXer()
      .uint8(13) // bend provider
      .address(this.pool.address) // vault
      .address(this.pool.token0.address)
      .address(to)
      .toString()
    return code
  }
}
