import { logger } from '@oogabooga/core/logger'
import {
  containsToken,
  type PoolCode,
  SWBeraPoolCode,
  type Token,
  YBeraPoolCode,
} from '@oogabooga/graph'
import { SWBERARPool, YBERAPool } from '@oogabooga/graph/tines'
import type { TokenManager } from 'src'
import type { Address } from 'viem'

// Add more in the future with type union
type StaticPoolMetadata =
  | {
      type: 'YBERA'
      WBERA: Address
      YBERA: Address
    }
  | {
      type: 'sWBERA'
      WBERA: Address
      sWBERA: Address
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

          this.pools.push(
            new YBeraPoolCode(new YBERAPool(token0.toRToken, token1.toRToken)),
          )
          break
        }
        case 'sWBERA': {
          const token0 = this.tokenManager.getKnownToken(metadata.WBERA)
          const token1 = this.tokenManager.getKnownToken(metadata.sWBERA)
          if (!token0 || !token1) {
            throw new Error(
              `Missing token for sWBERA pool: ${metadata.sWBERA} or ${metadata.WBERA}`,
            )
          }

          this.pools.push(
            new SWBeraPoolCode(
              new SWBERARPool(token0.toRToken, token1.toRToken),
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
