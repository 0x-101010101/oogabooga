/* eslint-disable @typescript-eslint/no-empty-function */
import { zeroAddress } from 'viem'
import type { ChainId } from '../../chain/index.js'
import { Native, WNATIVE, WNATIVE_ADDRESS } from '../../currency/index.js'
import { BridgeUnlimited, type RToken } from '../../tines/index.js'
import { NativeWrapBridgePoolCode, type PoolCode } from '../pool-codes/index.js'
import {
  type ChainLiquidityProviders,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  LiquidityProvider,
} from './LiquidityProvider.js'

export class NativeWrapProvider extends LiquidityProvider {
  poolCodes: PoolCode[]

  constructor(chainId: ChainId) {
    super(chainId)
    const native = Native.onChain(chainId)
    const nativeRToken: RToken = {
      address: zeroAddress,
      name: native.name,
      symbol: native.symbol,
      chainId: chainId,
      decimals: 18,
    }
    const bridge = new BridgeUnlimited({
      address: WNATIVE_ADDRESS[chainId],
      token0: nativeRToken,
      token1: WNATIVE[chainId] as RToken,
      fee: 0,
      swapGasCostBuy: 50_000,
      swapGasCostSell: 50_000,
    })
    this.poolCodes = [new NativeWrapBridgePoolCode(bridge)]
    this.lastUpdateBlock = -1
  }

  getType(): ChainLiquidityProviders {
    return LIQUIDITY_PROVIDERS_BY_CHAIN[this.chainId].NativeWrap
  }

  getPoolProviderName(): string {
    return 'NativeWrap'
  }

  startFetchPoolsData() {}
  async fetchPoolsForToken(): Promise<void> {}
  getCurrentPoolList(): PoolCode[] {
    return this.poolCodes
  }
  stopFetchPoolsData() {}
}
