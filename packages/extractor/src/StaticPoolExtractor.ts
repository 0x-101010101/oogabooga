import { logger } from '@oogabooga/core/logger'
import {
  containsToken,
  PberaPoolCode,
  type PoolCode,
  routeGasEstimates,
  STHypePoolCode,
  type Token,
  YBeraPoolCode,
} from '@oogabooga/graph'
import { PBERARPool, StHypeRPool, YBERAPool } from '@oogabooga/graph/tines'
import type { Address } from 'viem'
import type { TokenManager } from '../'

// Add more in the future with type union
type StaticPoolMetadata =
  | {
      type: 'YBERA'
      WBERA: Address
      YBERA: Address
    }
  | {
      type: 'STHYPE'
      WHYPE: Address
      STHYPE: Address
      stakingManager: Address
    }
  | {
      type: 'PBERA'
      PBERA: Address
      WBERA: Address
      stacker: Address
    }

export interface FactoryStaticPool {
  poolMetadata: StaticPoolMetadata[]
}

export class StaticPoolExtractor {
  readonly tokenManager: TokenManager
  readonly factory: FactoryStaticPool

  readonly pools: PoolCode[] = []

  started = false

  constructor(tokenManager: TokenManager, factory: FactoryStaticPool) {
    this.tokenManager = tokenManager
    this.factory = factory
  }

  start() {
    this.setupStaticPools()
    this.started = true
    logger.info(
      `StaticPoolExtractor is started and ready ${this.pools.length} pools`,
    )
  }

  private setupStaticPools() {
    for (const metadata of this.factory.poolMetadata) {
      const poolType = metadata.type
      switch (poolType) {
        case 'YBERA': {
          const token0 = this.tokenManager.getKnownToken(metadata.WBERA)
          const token1 = this.tokenManager.getKnownToken(metadata.YBERA)
          if (!token0 || !token1) {
            throw new Error(
              `Missing token for YBERA pool: ${metadata.WBERA} or ${metadata.YBERA}`,
            )
          }

          const rToken0 = token0.toRToken
          const rToken1 = token1.toRToken
          this.pools.push(
            new YBeraPoolCode(
              new YBERAPool({
                address: rToken1.address as Address,
                token0: rToken0,
                token1: rToken1,
                fee: 0,
                swapGasCostBuy: routeGasEstimates.YBERA_DEPOSIT,
                swapGasCostSell: routeGasEstimates.YBERA_WITHDRAW,
              }),
            ),
          )
          break
        }
        case 'PBERA': {
          const token0 = this.tokenManager.getKnownToken(metadata.WBERA)
          const token1 = this.tokenManager.getKnownToken(metadata.PBERA)
          if (!token0 || !token1) {
            throw new Error(
              `Missing token for PBERA pool: ${metadata.WBERA} or ${metadata.PBERA}`,
            )
          }

          const rToken0 = token0.toRToken
          const rToken1 = token1.toRToken
          this.pools.push(
            new PberaPoolCode(
              new PBERARPool({
                address: metadata.stacker,
                token0: rToken0,
                token1: rToken1,
                fee: 0,
                swapGasCostBuy: routeGasEstimates.PBERA_DEPOSIT,
                swapGasCostSell: routeGasEstimates.PBERA_DEPOSIT,
              }),
            ),
          )
          break
        }
        case 'STHYPE': {
          const token0 = this.tokenManager.getKnownToken(metadata.WHYPE)
          const token1 = this.tokenManager.getKnownToken(metadata.STHYPE)
          if (!token0 || !token1) {
            throw new Error(
              `Missing token for stHYPE pool: ${metadata.WHYPE} or ${metadata.STHYPE}`,
            )
          }

          const rToken0 = token0.toRToken
          const rToken1 = token1.toRToken
          this.pools.push(
            new STHypePoolCode(
              new StHypeRPool({
                address: metadata.stakingManager,
                token0: rToken0,
                token1: rToken1,
                fee: 0,
                swapGasCostBuy: routeGasEstimates.STHYPE_DEPOSIT,
                swapGasCostSell: 0,
              }),
            ),
          )
          break
        }
        // Add more static integrations below
        default:
          throw poolType satisfies never
      }
    }
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: PoolCode[]
    fetching: Promise<PoolCode | undefined>[]
  } {
    const prefetched = this.pools.filter((pool) => {
      if (
        containsToken(tokens0, pool.pool.token0) &&
        containsToken(tokens1, pool.pool.token1)
      ) {
        return true
      }
      if (
        containsToken(tokens1, pool.pool.token0) &&
        containsToken(tokens0, pool.pool.token1)
      ) {
        return true
      }

      return false
    })

    return {
      prefetched: prefetched,
      fetching: [],
    }
  }

  getCurrentPoolCodes(): PoolCode[] {
    return this.pools
  }

  isStarted(): boolean {
    return this.started
  }
}
