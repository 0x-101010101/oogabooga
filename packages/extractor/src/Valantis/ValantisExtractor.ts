import { logger } from '@oogabooga/core/logger'
import type {
  ChainLiquidityProviders,
  ValantisPoolCode,
} from '@oogabooga/graph'
import type { ValantisV2ChainId } from '@oogabooga/graph/config'
import type { PublicClient } from 'viem'
import type { FactoryValantis, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler.js'
import { ValantisKHypeTracker } from './PoolTrackers/ValantisKypeTracker'
import { ValantisSTHypeTracker } from './PoolTrackers/ValantisSTHypeTracker'

export class ValantisExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2

  started = false

  private readonly memoryProfiler = new MemoryProfiler('ValantisExtractor')

  private poolTrackers: Map<
    ChainLiquidityProviders<ValantisV2ChainId>,
    ValantisSTHypeTracker | ValantisKHypeTracker
  > = new Map()

  constructor(
    client: PublicClient,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
    factoriesConfig: FactoryValantis[],
  ) {
    this.client = client
    this.tokenManager = tokenManager
    this.logFilter = logFilter

    for (const factory of factoriesConfig) {
      if (factory.liquidityProvider === 'ValantisKhype') {
        const kHypeTracker = new ValantisKHypeTracker(
          this.client,
          this.logFilter,
          factory,
          this.tokenManager,
        )
        this.poolTrackers.set(factory.liquidityProvider, kHypeTracker)
      }
      if (factory.liquidityProvider === 'ValantisSThype') {
        const stHypeTracker = new ValantisSTHypeTracker(
          this.client,
          this.logFilter,
          factory,
          this.tokenManager,
        )
        this.poolTrackers.set(factory.liquidityProvider, stHypeTracker)
      }
    }
  }

  private async bootstrapValantisSubExtractors() {
    await Promise.all(
      this.poolTrackers
        .values()
        .toArray()
        .map((t) => t.start())
        .filter(Boolean),
    )
  }

  async start() {
    const t0 = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.bootstrapValantisSubExtractors()
    this.started = true
    logger.info(
      `Valantis Extractor ready in ${Math.round(performance.now() - t0)}ms`,
    )
  }

  getCurrentPoolCodes(): ValantisPoolCode[] {
    return this.poolTrackers
      .values()
      .toArray()
      .flatMap((t) => t.getCurrentPoolCodes())
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    const totalPools = this.poolTrackers
      .values()
      .toArray()
      .reduce((sum, tracker) => {
        return sum + tracker.getCurrentPoolCodes().length
      }, 0)

    return this.memoryProfiler.getMemoryUsage(totalPools, {
      poolTrackersCount: this.poolTrackers.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByTracker = Array.from(this.poolTrackers.entries()).reduce<
      Record<string, number>
    >((acc, [provider, tracker]) => {
      acc[provider] = tracker.getCurrentPoolCodes().length
      return acc
    }, {})

    const totalPools = Object.values(poolsByTracker).reduce(
      (sum, count) => sum + count,
      0,
    )

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      totalPools,
      poolsByTracker,
      {
        poolTrackersCount: this.poolTrackers.size,
        trackerTypes: Array.from(this.poolTrackers.keys()),
      },
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
