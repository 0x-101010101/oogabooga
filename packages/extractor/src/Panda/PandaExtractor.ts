import { BigIntMath } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { parseAbiItem } from 'abitype'
import { type EventType, type LogFilter2, TokenManager } from 'src'
import { MultiCallAggregator } from 'src/MulticallAggregator'
import { OBReaderAbi } from 'src/OBReader.abi'
import { PandaPoolCode, type Token, containsToken } from 'sushi'
import { PandaRPool } from 'sushi/tines'
import { type Address, type Log, type PublicClient, decodeEventLog } from 'viem'
import { PandaFactoryAbi } from './PandaFactory.abi'

export type PandaPoolInfo = {
  pool: Address
  pandaToken: Address
  baseToken: Address
  minTradeSize: bigint
  buyFee: number
  sellFee: number
  liquidity: bigint
  sqrtPa: bigint
  sqrtPb: bigint
  pandaReserve: bigint
  baseReserve: bigint
  totalRaise: bigint
  vestingPeriod: bigint
  graduated: boolean
}

export type FactoryPanda = {
  factory: Address
}

type PandaPoolTracker = {
  poolCode: PandaPoolCode
  graduated: boolean
  hasVesting: boolean
}

const PandaPoolEventsAbi = [
  parseAbiItem('event LiquidityMoved(uint256 amountPanda, uint256 amountBase)'),
  parseAbiItem(
    'event Sync(uint256 pandaReserve, uint256 baseReserve, uint256 sqrtPrice)',
  ),
  parseAbiItem(
    'event PoolInitialized(address pandaToken,address baseToken,uint256 sqrtPa,uint256 sqrtPb,uint256 tokensInPool,(uint16 buyFee, uint16 sellFee, uint16 graduationFee, uint16 deployerFeeShare) poolFees,address deployer)',
  ),
]

// TODO move somewhere else
const OBReader = '0x92Bfc41b2980131386629E67253387cDc5754c04'

export class PandaExtractor {
  readonly multiCallAggregator: MultiCallAggregator
  readonly tokenManager: TokenManager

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
        `weBeraTokens-${this.multiCallAggregator.chainId}`,
      )

    this.logFilter = logFilter
    logFilter.addFilter(PandaPoolEventsAbi, (logs) => {
      if (!logs) {
        logger.warning('Panda: Log collecting failed. Pools refetching')
        return this.addOrUpdatePoolsFromFactory()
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

  private getPoolTrackerFromPoolInfo(
    poolInfo: PandaPoolInfo,
    baseToken: Token,
    pandaToken: Token,
  ) {
    return {
      poolCode: new PandaPoolCode(
        new PandaRPool(
          poolInfo.pool,
          baseToken.toRToken,
          pandaToken.toRToken,
          poolInfo.baseReserve,
          poolInfo.pandaReserve,
          poolInfo.buyFee / 10000,
          poolInfo.sellFee / 10000,
          poolInfo.liquidity,
          poolInfo.sqrtPa,
          poolInfo.sqrtPb,
          poolInfo.minTradeSize,
          poolInfo.totalRaise,
        ),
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

    await this.addOrUpdatePoolsFromFactory()

    logger.info(
      `Panda is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.poolMap.size} pools`,
    )
    this.started = true
  }

  private async addOrUpdatePoolsFromFactory() {
    const poolLength = await this.multiCallAggregator.callValue<bigint>(
      this.factory.factory,
      PandaFactoryAbi,
      'allPoolsLength',
    )
    const batchSize = 300n
    const poolData = []

    for (const i of _.range(
      0,
      Number(poolLength),
      (x) => x,
      Number(batchSize),
    )) {
      const skip = BigInt(i)
      const limit = BigIntMath.min(BigInt(batchSize), poolLength - skip)
      const pools = await this.multiCallAggregator.callValue<PandaPoolInfo[]>(
        OBReader,
        OBReaderAbi,
        'getPandaPools',
        [this.factory.factory, skip, limit],
      )
      poolData.push(...pools)
    }

    const poolTrackers = (
      await Promise.all(
        poolData.map(async (pool) => {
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
      this.poolMap.set(pool.poolCode.pool.address.toLowerCase(), pool)
    }
  }

  private getActivePools(): PandaPoolCode[] {
    return this.poolMap
      .values()
      .filter((p) => !p.graduated && !p.hasVesting)
      .map((p) => p.poolCode)
      .toArray()
  }

  getPoolsBetweenTokenSets(
    tokens0: Token[],
    tokens1: Token[],
  ): {
    prefetched: PandaPoolCode[]
    fetching: Promise<PandaPoolCode | undefined>[]
  } {
    const prefetched = this.getActivePools().filter((poolCode) => {
      const tokens0hasToken0 = containsToken(tokens0, poolCode.pool.token0)
      const tokens1HasToken1 = containsToken(tokens1, poolCode.pool.token1)
      if (tokens0hasToken0 && tokens1HasToken1) return true

      const tokens0hasToken1 = containsToken(tokens0, poolCode.pool.token1)
      const tokens1HasToken0 = containsToken(tokens1, poolCode.pool.token0)
      return tokens0hasToken1 && tokens1HasToken0
    })

    return { prefetched, fetching: [] }
  }

  getCurrentPoolCodes(): PandaPoolCode[] {
    return this.getActivePools()
  }

  isStarted(): boolean {
    return this.started
  }
}
