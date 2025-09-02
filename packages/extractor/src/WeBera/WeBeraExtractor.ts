import { logger } from '@oogabooga/core/logger'
import { containsToken, type Token, WeBeraPoolCode } from '@oogabooga/graph'
import { WeBeraRPool } from '@oogabooga/graph/tines'
import {
  type Address,
  decodeEventLog,
  type Log,
  type PublicClient,
  parseAbiItem,
} from 'viem'
import {
  type EventType,
  type LogFilter2,
  MemoryProfiler,
  MultiCallAggregator,
  TokenManager,
} from '../'
import { WeBeraVaultAbi } from './WeBeraVaultAbi'

export type FactoryWeBera = {
  vaults: { vault: Address; asset: Address }[]
}

const WeBeraEventsAbi = [
  parseAbiItem(
    `event Harvest(address indexed strategy,uint256 profit,uint256 loss,uint256 currentDebt,uint256 totalFees,uint256 totalRefunds)`,
  ),
  parseAbiItem(
    `event DebtUpdated(address indexed strategy, uint256 oldDebt, uint256 newDebt)`,
  ),
  parseAbiItem(`event StrategyRevoked(address indexed strategy)`),
  parseAbiItem(
    `event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)`,
  ),
  parseAbiItem(
    `event Withdraw(address indexed sender,address indexed receiver,address indexed owner,uint256 assets,uint256 shares)`,
  ),
]

type WeBeraVaultTracker = {
  poolCode: WeBeraPoolCode
  latestBlock: number
}

export class WeBeraExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager

  readonly factory: FactoryWeBera

  // asset -> vault
  readonly poolMap: Map<string, WeBeraVaultTracker> = new Map()
  readonly ignoredPools: Set<string> = new Set()

  readonly logFilter: LogFilter2
  started = false

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('WeBeraExtractor')

  constructor(
    client: PublicClient,
    factory: FactoryWeBera,
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)
    this.factory = factory

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `weBeraTokens-${this.multiCallAggregator.chainId}`,
      )

    this.logFilter = logFilter
    logFilter.addFilter(WeBeraEventsAbi, (logs) => {
      if (!logs) {
        logger.warning('WeBeraExt: Log collecting failed. Pools refetching')
        return this.updateVaults()
      }

      const eventTypeCount = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      } satisfies Record<EventType, number>

      for (const log of logs) {
        const eventType = this.processLog(log)
        eventTypeCount[eventType] += 1
      }

      const blockNumber =
        logs.length > 0
          ? Number(logs[logs.length - 1].blockNumber || 0)
          : '<undefined>'
      const { eventKnown, eventIgnore, eventUnknown, eventRemoved } =
        eventTypeCount
      const eventInfo = [
        eventKnown > 0 ? `${eventKnown} known` : '',
        eventIgnore > 0 ? `${eventIgnore} ignore` : '',
        eventUnknown > 0 ? `${eventUnknown} unknown` : '',
        eventRemoved > 0 ? `${eventRemoved} removed` : '',
      ]
        .filter((e) => e !== '')
        .join(', ')

      logger.info(
        `WeBera: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    const { args, eventName } = decodeEventLog({
      abi: WeBeraEventsAbi,
      data: log.data,
      topics: log.topics,
    })
    if (log.blockNumber === null) {
      logger.warning('WeBeraExt: Log blockNumber is null', { log })
      return 'eventIgnore'
    }
    if (this.ignoredPools.has(log.address.toLowerCase())) {
      return 'eventIgnore'
    }

    const vault = this.getVault(log.address)

    if (!vault) {
      // If escalates then add ignore table
      this.ignoredPools.add(log.address.toLowerCase())
      return 'eventUnknown'
    }

    if (log.removed) {
      this.updateVault(vault)
    }

    switch (eventName) {
      case 'Harvest':
        this.updateVault(vault)
        logger.info('WeBeraExt: Harvest event', { log })
        return 'eventKnown'
      case 'DebtUpdated':
      case 'StrategyRevoked': {
        this.updateVault(vault)
        return 'eventKnown'
      }
      case 'Deposit': {
        const { assets, shares } = args
        // Increase in idle assets (res0)
        // Increase total supply (res1)
        this.addVaultReserves(vault, assets, shares, Number(log.blockNumber))
        return 'eventKnown'
      }
      case 'Withdraw': {
        const { assets, shares } = args
        // Decrease in idle assets (res0)
        // Decrease total supply (res1)
        this.addVaultReserves(vault, -assets, -shares, Number(log.blockNumber))
        return 'eventKnown'
      }
      default: {
        logger.warning('WeBeraExt: Unknown event', { log })
        return 'eventUnknown'
      }
    }
  }

  private addVaultReserves(
    vault: WeBeraVaultTracker,
    res0Delta: bigint,
    res1Delta: bigint,
    blockNumber: number,
  ) {
    // Don't apply change if block has already been seen
    if (blockNumber < vault.latestBlock) {
      return
    }

    if (!vault.poolCode.pool.addReserves(res0Delta, res1Delta)) {
      this.updateVault(vault)
    }
  }

  private getVault(address: Address) {
    return this.poolMap.get(address.toLowerCase())
  }

  private updateVaults() {
    // Ensure they dont fail together
    return Promise.allSettled(
      this.poolMap.values().map(async (vault) => this.updateVault(vault)),
    )
  }

  private async updateVault(vault: WeBeraVaultTracker) {
    const { totalIdleAssets, totalOutstandingDebt, totalSupply, blockNumber } =
      await this.queryVaultDataOnChain(vault.poolCode.pool.address)

    if (blockNumber <= vault.latestBlock) {
      return logger.info(
        `Pool data is outdated-${vault.poolCode.pool.uniqueID()}`,
        undefined,
      )
    }

    vault.poolCode.pool = WeBeraRPool.from(
      vault.poolCode.pool.token0,
      vault.poolCode.pool.token1,
      totalIdleAssets,
      totalOutstandingDebt,
      totalSupply,
    )
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addPoolsFromFactory()

    logger.info(
      `WeBeraExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.poolMap.size} pools`,
    )
    this.started = true
  }

  private async queryVaultDataOnChain(vault: Address) {
    const { returnValues, blockNumber } =
      await this.multiCallAggregator.callContractSameBlock(
        vault,
        WeBeraVaultAbi,
        [
          ['totalIdleAssets', []],
          ['totalOutstandingDebt', []],
          ['totalSupply', []],
        ],
      )
    const [totalIdleAssets, totalOutstandingDebt, totalSupply] =
      returnValues as [bigint, bigint, bigint, bigint]

    return {
      totalIdleAssets,
      totalOutstandingDebt,
      totalSupply,
      blockNumber,
    }
  }

  private async addPoolsFromFactory() {
    return Promise.all(
      this.factory.vaults.map(async ({ vault, asset }) => {
        const vaultToken = this.tokenManager.getKnownToken(vault)
        const assetToken = this.tokenManager.getKnownToken(asset)
        if (!vaultToken) {
          throw new Error(`WeBeraExt: unknown vault token ${vault}`)
        }

        const {
          totalIdleAssets,
          totalOutstandingDebt,
          totalSupply,
          blockNumber,
        } = await this.queryVaultDataOnChain(vault)

        if (!assetToken) {
          throw new Error(`WeBeraExt: unknown asset token ${asset}`)
        }

        const pool = WeBeraRPool.from(
          assetToken.toRToken,
          vaultToken.toRToken,
          totalIdleAssets,
          totalOutstandingDebt,
          totalSupply,
        )

        const poolCode = new WeBeraPoolCode(pool)

        this.poolMap.set(vault.toLowerCase(), {
          poolCode,
          latestBlock: blockNumber,
        })
      }),
    )
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: WeBeraPoolCode[]
    fetching: Promise<WeBeraPoolCode | undefined>[]
  } {
    const prefetched = this.poolMap
      .values()
      .filter((vault) => {
        const tokens0hasToken0 = containsToken(
          tokens0,
          vault.poolCode.pool.token0,
        )
        const tokens1HasToken1 = containsToken(
          tokens1,
          vault.poolCode.pool.token1,
        )
        if (tokens0hasToken0 && tokens1HasToken1) return true

        const tokens0hasToken1 = containsToken(
          tokens0,
          vault.poolCode.pool.token1,
        )
        const tokens1HasToken0 = containsToken(
          tokens1,
          vault.poolCode.pool.token0,
        )
        return tokens0hasToken1 && tokens1HasToken0
      })
      .map((vault) => vault.poolCode)
      .toArray()

    return { prefetched, fetching: [] }
  }

  getCurrentPoolCodes(): WeBeraPoolCode[] {
    return this.poolMap
      .values()
      .map((p) => p.poolCode)
      .toArray()
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      vaultsConfigured: this.factory.vaults.length,
      ignoredPoolsCount: this.ignoredPools.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = Array.from(this.poolMap.values()).reduce<
      Record<string, number>
    >((acc, vault) => {
      const hasIdleAssets = vault.poolCode.pool.reserve0 > 0n
      const hasOutstandingDebt = vault.poolCode.pool.reserve1 > 0n
      const status = `idle:${hasIdleAssets ? 'yes' : 'no'}_debt:${hasOutstandingDebt ? 'yes' : 'no'}`
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        vaultsConfigured: this.factory.vaults.length,
        ignoredPoolsCount: this.ignoredPools.size,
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
