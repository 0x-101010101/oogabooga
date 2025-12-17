import {
  reliableFetchJson,
  type SafePromise,
  safeError,
  safeResult,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { containsToken, type Token } from '@oogabooga/graph/currency'
import { PandaPoolCode } from '@oogabooga/graph/router'
import { PandaRPool } from '@oogabooga/graph/tines'
import { parseAbiItem } from 'abitype'
import { gql } from 'graphql-request'
import { type Address, decodeEventLog, type Log, type PublicClient } from 'viem'
import {
  type EventType,
  type LogFilter2,
  responseSchema,
  TokenManager,
} from '../'
import { MemoryProfiler } from '../MemoryProfiler'
import { MultiCallAggregator } from '../MulticallAggregator'
import { OBReaderAbi } from '../OBReader.abi'
import { PandaFactoryAbi } from './PandaFactory.abi'
import type {
  FactoryPanda,
  PandaPoolInfo,
  PandaPoolMetaData,
  PandaPoolTracker,
} from './types'

export const PandaPoolEventsAbi = [
  parseAbiItem('event LiquidityMoved(uint256 amountPanda, uint256 amountBase)'),
  parseAbiItem(
    'event Sync(uint256 pandaReserve, uint256 baseReserve, uint256 sqrtPrice)',
  ),
  parseAbiItem(
    'event PoolInitialized(address pandaToken,address baseToken,uint256 sqrtPa,uint256 sqrtPb,uint256 tokensInPool,(uint16 buyFee, uint16 sellFee, uint16 graduationFee, uint16 deployerFeeShare) poolFees,address deployer)',
  ),
]

export class PandaExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager
  private readonly memoryProfiler = new MemoryProfiler('PandaExtractor')

  readonly factory: FactoryPanda

  poolMap: Map<string, PandaPoolTracker> = new Map()

  readonly logFilter: LogFilter2
  started = false

  constructor(
    client: PublicClient,
    factory: FactoryPanda,
    cacheDir: string,
    logFilter: LogFilter2,
    readonly OBReader: Address,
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
        `pandaTokens-${this.multiCallAggregator.chainId}`,
      )

    this.logFilter = logFilter
    logFilter.addFilter(PandaPoolEventsAbi, (logs) => {
      if (!logs) {
        logger.warning('Panda: Log collecting failed. Pools refetching')
        return this.updatePools()
      }

      const eventTypeCount = {
        eventKnown: 0,
        eventUnknown: 0,
        eventIgnore: 0,
        eventRemoved: 0,
      } satisfies Record<EventType, number>
      const eventNames = []

      for (const log of logs) {
        const [eventType, eventName] = this.processLog(log)
        eventTypeCount[eventType] += 1
        if (eventType === 'eventKnown') eventNames.push(eventName)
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
        `Panda: Block ${blockNumber} ${logs.length} logs (${_.listify(
          _.counting(eventNames, (x) => x),
          (eventName, count) => `${eventName}: ${count}`,
        ).join(',')}) (${eventInfo})`,
      )
    })
  }

  private async updatePools() {
    const activePools = this.getActivePools()
    const poolAddresses = activePools.map((meta) => meta.pool.address)
    const poolsData = await this.fetchPoolsDataOnChain(poolAddresses)

    const poolTrackers = poolsData
      .map((poolMetaData) => {
        const pool = poolMetaData[1]
        const token0 = this.tokenManager.getKnownToken(pool.baseToken)
        const token1 = this.tokenManager.getKnownToken(pool.pandaToken)

        if (!token0 || !token1) {
          logger.warning(
            `PandaExt: Token not found ${pool.baseToken} ${pool.pandaToken}`,
          )
          return null
        }
        return this.getPoolTrackerFromPoolInfo(pool, token0, token1)
      })
      .filter((x) => !!x)

    for (const pool of poolTrackers) {
      const p = pool.poolCode.pool
      this.poolMap.set(p.address.toLowerCase(), pool)
      logger.extractorInfo(
        `Panda: Pool updated-${p.address} ${p.token0.symbol}-${p.token1.symbol}`,
      )
    }
  }

  private processLog(
    log: Log,
  ): [Exclude<EventType, 'eventKnown'>] | ['eventKnown', string] {
    const { args, eventName } = decodeEventLog({
      abi: PandaPoolEventsAbi,
      data: log.data,
      topics: log.topics,
    })

    if (log.removed) {
      this.addOrUpdatePoolByAddress(log.address)
      return ['eventRemoved']
    }

    const pool = this.getPoolTracker(log.address)

    switch (eventName) {
      case 'Sync': {
        if (!pool) {
          return ['eventIgnore']
        }
        pool.poolCode.pool.updateReserves(args.baseReserve, args.pandaReserve)
        return ['eventKnown', eventName]
      }
      case 'LiquidityMoved': {
        if (!pool) {
          return ['eventIgnore']
        }
        pool.graduated = true
        return ['eventKnown', eventName]
      }
      case 'PoolInitialized': {
        if (pool) {
          return ['eventIgnore']
        }
        this.addOrUpdatePoolByAddress(log.address).then((poolTracker) => {
          if (poolTracker) {
            logger.info(
              `PandaExt: New Panda Pool Added ${poolTracker?.poolCode.pool.token1.symbol}/${poolTracker?.poolCode.pool.token0.symbol}`,
            )
          }
        })
        return ['eventKnown', eventName]
      }
    }
  }

  private async fetchPoolDataOnChain(
    poolAddr: Address,
  ): Promise<[boolean, PandaPoolInfo]> {
    const { returnValues } = await this.multiCallAggregator.callSameBlock([
      {
        abi: PandaFactoryAbi,
        address: this.factory.factory,
        functionName: 'isLegitPool',
        args: [poolAddr],
      },
      {
        abi: OBReaderAbi,
        address: this.OBReader,
        functionName: 'getPandaPool',
        args: [poolAddr],
      },
    ])
    return returnValues as [boolean, PandaPoolInfo]
  }

  private async fetchPoolsDataOnChain(
    poolAddrs: Address[],
  ): Promise<[boolean, PandaPoolInfo][]> {
    // Prepare calls for all pool addresses
    const calls = poolAddrs.flatMap((poolAddr) => [
      {
        abi: PandaFactoryAbi,
        address: this.factory.factory,
        functionName: 'isLegitPool',
        args: [poolAddr],
      },
      {
        abi: OBReaderAbi,
        address: this.OBReader,
        functionName: 'getPandaPool',
        args: [poolAddr],
      },
    ])

    const { returnValues } = await this.multiCallAggregator.callSameBlock(calls)
    const results: [boolean, PandaPoolInfo][] = []
    for (let i = 0; i < returnValues.length; i += 2) {
      const isLegit = returnValues[i] as boolean
      const poolInfo = returnValues[i + 1] as PandaPoolInfo
      results.push([isLegit, poolInfo])
    }

    return results
  }

  private getPoolTrackerFromPoolInfo(
    poolInfo: PandaPoolInfo,
    baseToken: Token,
    pandaToken: Token,
  ) {
    return {
      poolCode: new PandaPoolCode(
        new PandaRPool({
          address: poolInfo.pool,
          token0: baseToken.toRToken,
          token1: pandaToken.toRToken,
          reserve0: poolInfo.baseReserve,
          reserve1: poolInfo.pandaReserve,
          buyFee: poolInfo.buyFee / 10000,
          sellFee: poolInfo.sellFee / 10000,
          liquidity: poolInfo.liquidity,
          sqrtPa: poolInfo.sqrtPa,
          sqrtPb: poolInfo.sqrtPb,
          minTradeSize: poolInfo.minTradeSize,
          totalRaise: poolInfo.totalRaise,
        }),
      ),
      graduated: poolInfo.graduated,
      hasVesting: poolInfo.vestingPeriod > 0n,
    }
  }

  private async addOrUpdatePoolByAddress(poolAddr: Address) {
    const [isPoolLegit, poolData] = await this.fetchPoolDataOnChain(poolAddr)
    if (!isPoolLegit) {
      logger.warning(`PandaExt: Pool not legit ${poolAddr}`, poolData)
      return
    }

    const [baseToken, pandaToken] = await Promise.all([
      this.tokenManager.findToken(poolData.baseToken),
      this.tokenManager.findToken(poolData.pandaToken),
    ])
    if (!baseToken || !pandaToken) {
      logger.warning(
        `PandaExt: Token not found ${poolData.baseToken} ${poolData.pandaToken}`,
      )
      return
    }
    const poolTracker = this.getPoolTrackerFromPoolInfo(
      poolData,
      baseToken,
      pandaToken,
    )
    this.poolMap.set(poolData.pool.toLowerCase(), poolTracker)
    return poolTracker
  }

  private getPoolTracker(pool: Address): PandaPoolTracker | undefined {
    return this.poolMap.get(pool.toLowerCase())
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    logger.info(
      `Panda is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.poolMap.size} pools`,
    )
    this.started = true
  }

  private getActivePools(): PandaPoolCode[] {
    return this.poolMap
      .values()
      .filter((p) => !p.graduated && !p.hasVesting)
      .map((p) => p.poolCode)
      .toArray()
  }

  getPoolsBetweenTokenSets(tokensA: Token[], tokensB: Token[]) {
    const tokenPairs = tokensA.flatMap((tokenA) =>
      tokensB.map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokensA, tokensB),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  getPoolsForTokens(tokensA: Token[], tokensB: Token[]) {
    const tokenPairs = tokensA.flatMap((tokenA, i) =>
      tokensA.slice(i + 1).map((tokenB) => [tokenA, tokenB] as [Token, Token]),
    )
    return {
      prefetched: this.getPrefetchedPoolsForTokenPairs(tokensA, tokensB),
      fetching: this.getFetchingPoolsForTokenPairs(tokenPairs),
    }
  }

  private getPrefetchedPoolsForTokenPairs(
    tokensA: Token[],
    tokensB: Token[],
  ): PandaPoolCode[] {
    return this.getActivePools().filter((poolCode) => {
      const tokens0hasToken0 = containsToken(tokensA, poolCode.pool.token0)
      const tokens1HasToken1 = containsToken(tokensB, poolCode.pool.token1)
      if (tokens0hasToken0 && tokens1HasToken1) return true

      const tokens0hasToken1 = containsToken(tokensA, poolCode.pool.token1)
      const tokens1HasToken0 = containsToken(tokensB, poolCode.pool.token0)
      return tokens0hasToken1 && tokens1HasToken0
    })
  }

  private async getFetchingPoolsForTokenPairs(
    tokenPairs: [Token, Token][],
  ): Promise<PandaPoolCode[]> {
    const [error, poolsMetadata] = await this.queryPoolsMetadata()
    if (error) throw error

    const eligiblePoolsMetadata = tokenPairs
      .map(([token0, token1]) => {
        ;[token0, token1] = token0.sortsBefore(token1)
          ? [token0, token1]
          : [token1, token0]

        return poolsMetadata.find((pm) => {
          const baseToken = token0.sortsBefore(token1)
            ? pm.baseToken
            : pm.pandaToken
          const pandaToken = token0.sortsBefore(token1)
            ? pm.pandaToken
            : pm.baseToken

          return (
            baseToken.id.toLowerCase() === token0.address.toLowerCase() &&
            pandaToken.id.toLowerCase() === token1.address.toLowerCase()
          )
        })
      })
      .filter(
        (item: PandaPoolMetaData | undefined): item is PandaPoolMetaData => {
          if (!item) return false

          const poolTracker = this.getPoolTracker(item.id)
          return !poolTracker
        },
      )
    // the subgraph doesnt return all info we need for PandaPools
    // so we use it to get the Ids we need and then make a multicall query
    // to the OBReader for reading multiple panda pools
    const poolAddresses = eligiblePoolsMetadata.map((meta) => meta.id)
    const poolsData = await this.fetchPoolsDataOnChain(poolAddresses)

    // filter out any pools by legitimacy since we are adding them
    // for the first time here.
    const legitPoolInfos = poolsData
      .filter(([isValid, _]) => isValid)
      .map(([_, poolInfo]) => poolInfo)

    const poolTrackers = (
      await Promise.all(
        legitPoolInfos.map(async (pool) => {
          const [baseToken, pandaToken] = await Promise.all([
            this.tokenManager.findToken(pool.baseToken),
            this.tokenManager.findToken(pool.pandaToken),
          ])
          if (!baseToken || !pandaToken) {
            logger.warning(
              `PandaExt: Token not found ${pool.baseToken} ${pool.pandaToken}`,
            )
            return null
          }
          return this.getPoolTrackerFromPoolInfo(pool, baseToken, pandaToken)
        }),
      )
    ).filter((x) => !!x)

    for (const pool of poolTrackers) {
      const p = pool.poolCode.pool
      this.poolMap.set(p.address.toLowerCase(), pool)
      logger.extractorInfo(
        `Panda: Pool added-${p.address} ${p.token0.symbol}-${p.token1.symbol}`,
      )
    }

    return poolTrackers.map(({ poolCode }) => poolCode)
  }

  private queryPoolsMetadata = async (): SafePromise<PandaPoolMetaData[]> => {
    const poolMap = new Map<string, PandaPoolMetaData>()
    const batchSize = 1000
    let skip = 0
    let hasMore = true

    while (hasMore) {
      const variables = {
        first: batchSize,
        skip,
      }

      const [error, result] = await reliableFetchJson(
        responseSchema,
        new Request(this.factory.subgraphUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: gql`
             query FetchPools($first: Int!, $skip: Int!) {
              basePools: pandaPools(first: $first, skip: $skip) {
                id
                baseToken { id }
                pandaToken { id }
              },   
            }
          `,
            variables,
          }),
        }),
      )

      if (error) return safeError(error)

      const basePools: PandaPoolMetaData[] = result.data.basePools || []
      basePools.forEach((pool) => {
        poolMap.set(pool.id, pool)
      })

      hasMore = basePools.length === batchSize
      if (hasMore) skip += batchSize
    }

    return safeResult(Array.from(poolMap.values()))
  }

  getCurrentPoolCodes(): PandaPoolCode[] {
    return this.getActivePools()
  }

  isStarted(): boolean {
    return this.started
  }

  getMemoryUsage() {
    const poolCount = this.poolMap.size
    const graduatedPools = Array.from(this.poolMap.values()).filter(
      (p) => p.graduated,
    ).length
    const vestingPools = Array.from(this.poolMap.values()).filter(
      (p) => p.hasVesting,
    ).length

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      graduatedPools,
      vestingPools,
      activePools: poolCount - graduatedPools,
    })
  }

  getDetailedMemoryAnalysis() {
    const pools = Array.from(this.poolMap.values())
    const poolsByStatus = {
      active: pools.filter((p) => !p.graduated && !p.hasVesting).length,
      graduated: pools.filter((p) => p.graduated).length,
      vesting: pools.filter((p) => p.hasVesting).length,
    }

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
