import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph'
import { bHoneyTokenAbi } from '@oogabooga/graph/abi'
import { BerpPoolCode } from '@oogabooga/graph/router'
import { BerpRPool, type RToken } from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  type Log,
  type PublicClient,
  parseAbiItem,
  zeroAddress,
} from 'viem'
import { Counter } from './Counter.js'
import type { LogFilter2 } from './LogFilter2.js'
import { MemoryProfiler } from './MemoryProfiler.js'
import { MultiCallAggregator } from './MulticallAggregator.js'
import { TokenManager } from './TokenManager.js'

export interface FactoryBerp {
  vaultToken: Address
  assetToken: Address
}

const BerpVaultEventListenAbi = [
  parseAbiItem(
    'event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)',
  ),
  parseAbiItem(
    'event Withdraw(address indexed sender, address indexed receiver, address indexed owner, uint256 assets, uint256 shares)',
  ),
  parseAbiItem('event ShareToAssetsPriceUpdated(uint256 shareToAssetsPrice)'),
]

export class BerpExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager

  readonly factories: FactoryBerp[]
  // vaultToken address as the key
  readonly poolMap: Map<string, BerpPoolCode> = new Map()

  readonly logFilter: LogFilter2
  readonly taskCounter: Counter
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('Berp')

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factories: FactoryBerp[],
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.factories = factories

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `berpTokens-${this.multiCallAggregator.chainId}`,
      )
    this.taskCounter = new Counter(() => {
      // do nothing
    })

    this.logFilter = logFilter
    logFilter.addFilter(BerpVaultEventListenAbi, (logs?: Log[]) => {
      if (logs) {
        let eventKnown = 0
        let eventUnknown = 0
        const eventIgnore = 0
        let eventRemoved = 0
        logs.forEach((l) => {
          const data = decodeEventLog({
            abi: BerpVaultEventListenAbi,
            data: l.data,
            topics: l.topics,
          })

          const poolCode = this.poolMap.get(l.address.toLowerCase())

          if (!poolCode) {
            eventUnknown++
            return
          }

          if (l.removed) {
            eventRemoved++
            this.updatePool(poolCode)
            return
          }

          const pool = poolCode.pool
          switch (data.eventName) {
            case 'Deposit':
            case 'Withdraw':
              this.updateAvailableToMint(poolCode)
              eventKnown++
              break
            case 'ShareToAssetsPriceUpdated':
              pool.updateShareToAssetsPrice(data.args.shareToAssetsPrice)
              eventKnown++
              break
            default:
              logger.warning('Berp: Unexpected event type')
          }
        })

        const blockNumber =
          logs.length > 0
            ? Number(logs[logs.length - 1].blockNumber || 0)
            : '<undefined>'
        const eventInfo = [
          eventKnown > 0 ? `${eventKnown} known` : '',
          eventIgnore > 0 ? `${eventIgnore} ignore` : '',
          eventUnknown > 0 ? `${eventUnknown} unknown` : '',
          eventRemoved > 0 ? `${eventRemoved} removed` : '',
        ]
          .filter((e) => e !== '')
          .join(', ')

        this.consoleLog(
          `Block ${blockNumber} ${logs.length} logs (${eventInfo}), jobs: ${this.taskCounter.counter}`,
        )
      } else {
        logger.extractorWarning('Berp: Log collecting failed. Pools refetching')
      }
    })
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await Promise.all(
      this.factories.map((factories) => this.addPoolsFromFactory(factories)),
    )

    this.consoleLog(
      `BerpExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
  }

  async updatePool(poolCode: BerpPoolCode) {
    this.taskCounter.inc()
    try {
      const pool = poolCode.pool

      // TODO: refactor me repeating
      const { returnValues } =
        await this.multiCallAggregator.callContractSameBlock(
          pool.address,
          bHoneyTokenAbi,
          [
            ['maxMint', [zeroAddress]],
            ['shareToAssetsPrice', []],
          ],
        )
      const [maxMint, shareToAssetsPrice] = returnValues as [bigint, bigint]
      pool.updateAvailableToMint(maxMint)
      pool.updateShareToAssetsPrice(shareToAssetsPrice)
    } catch (e) {
      logger.extractorWarning(
        `Berp pool ${poolCode.pool.address} update fail`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  // TODO: rename this function to something more appropriate
  async updateAvailableToMint(poolCode: BerpPoolCode) {
    this.taskCounter.inc()
    try {
      const pool = poolCode.pool
      const [availableToMint] = await this.getMaxMint(pool.address)
      pool.updateAvailableToMint(availableToMint)
    } catch (e) {
      logger.extractorWarning(
        `Berp pool ${poolCode.pool.address} update fail`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  getPoolsForTokens(tokensUnique: Token[]): {
    prefetched: BerpPoolCode[]
    fetching: Promise<BerpPoolCode | undefined>[]
  } {
    const prefetched: BerpPoolCode[] = []
    for (let i = 0; i < tokensUnique.length; ++i) {
      const t0 = tokensUnique[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = i + 1; j < tokensUnique.length; ++j) {
        const t1 = tokensUnique[j]
        this.factories.forEach((pools) => {
          const poolCode = this.getPoolForTokenPair(pools.vaultToken, t0, t1)
          if (poolCode) prefetched.push(poolCode)
        })
      }
    }
    return {
      prefetched,
      fetching: [],
    }
  }

  getPoolsBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): {
    prefetched: BerpPoolCode[]
    fetching: Promise<BerpPoolCode | undefined>[]
  } {
    const prefetched: BerpPoolCode[] = []
    for (let i = 0; i < tokensUnique1.length; ++i) {
      const t0 = tokensUnique1[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = 0; j < tokensUnique2.length; ++j) {
        const t1 = tokensUnique2[j]
        this.factories.forEach((pools) => {
          const poolCode = this.getPoolForTokenPair(pools.vaultToken, t0, t1)
          if (poolCode) prefetched.push(poolCode)
        })
      }
    }
    return {
      prefetched,
      fetching: [],
    }
  }

  getPoolForTokenPair(
    // Pool == vaultToken
    pool: Address,
    token0: Token,
    token1: Token,
  ) {
    const poolCode = this.poolMap.get(pool.toLowerCase())
    if (!poolCode) return

    if (
      token0.address.toLowerCase() ===
        poolCode.pool.token0.address.toLowerCase() &&
      token1.address.toLowerCase() === poolCode.pool.token1.address
    ) {
      return poolCode
    }

    if (
      token0.address.toLowerCase() ===
        poolCode.pool.token1.address.toLowerCase() &&
      token1.address.toLowerCase() ===
        poolCode.pool.token0.address.toLowerCase()
    )
      return poolCode

    // Not found
    return
  }

  async addPoolsFromFactory(factory: FactoryBerp) {
    if (
      !this.factories.find(
        ({ vaultToken }) =>
          vaultToken.toLowerCase() === factory.vaultToken.toLowerCase(),
      )
    ) {
      logger.warning('Berp factory not found', { factory })
      return
    }

    try {
      const poolState = this.poolMap.get(factory.vaultToken.toLowerCase())
      if (poolState) {
        return
      }

      // Query all the data to create the pool that we want
      const { returnValues } =
        await this.multiCallAggregator.callContractSameBlock(
          factory.vaultToken,
          bHoneyTokenAbi,
          [
            ['maxMint', [zeroAddress]],
            ['shareToAssetsPrice', []],
          ],
        )
      const [maxMint, shareToAssetsPrice] = returnValues as [bigint, bigint]

      const vaultToken = this.tokenManager.getKnownToken(factory.vaultToken)
      const assetToken = this.tokenManager.getKnownToken(factory.assetToken)

      if (!vaultToken || !assetToken) {
        logger.error(
          `Berp tokens not found ${factory.vaultToken} ${factory.assetToken}`,
        )
        return
      }

      // Create the RPool and PoolCodes accordingly
      const pool = new BerpRPool(
        factory.vaultToken,
        assetToken.toRToken,
        vaultToken.toRToken,
        maxMint,
        shareToAssetsPrice,
      )
      const poolCode = new BerpPoolCode(pool)

      this.poolMap.set(pool.address.toLowerCase(), poolCode)
    } catch (e) {
      logger.extractorError(
        `Berp add pools from factory ${factory.vaultToken}`,
        e,
      )
      return
    }
  }

  getCurrentPoolCodes(): BerpPoolCode[] {
    return [...this.poolMap.values()]
  }

  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) || 0
      tokenMap.set(token as Token, num + 1)
    }
    Array.from(this.poolMap.values()).forEach((poolCode) => {
      add(poolCode.pool.token0)
      add(poolCode.pool.token1)
    })
  }

  private async getMaxMint(pool: Address) {
    const { returnValues: reserves } =
      await this.multiCallAggregator.callContractSameBlock(
        pool,
        bHoneyTokenAbi,
        [['maxMint', [zeroAddress]]],
      )
    return reserves as [bigint]
  }

  private consoleLog(log: string) {
    logger.extractorInfo(`Berp-${this.multiCallAggregator.chainId}: ${log}`)
  }

  isStarted() {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size)
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = { active: this.poolMap.size }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
    )
  }

  takeMemorySnapshot(label: string) {
    this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
