// import EventEmitter from 'node:events'
import {
  AddressMap,
  combinePairs,
  loopInterval,
  toLowerCaseAddress,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  type RouterConfig,
  STABLES,
} from '@oogabooga/graph/config'
import {
  Native,
  Token,
  type Type,
  WNATIVE_ADDRESS,
} from '@oogabooga/graph/currency'
import { IncrementalPricer } from '@oogabooga/graph/pricing'
import {
  BurvePoolCode,
  type ChainLiquidityProviders,
  deserializePoolsBinary,
  getStaticPoolCodes,
  type PoolCode,
} from '@oogabooga/graph/router'
import type { RPool } from '@oogabooga/graph/tines'
import { type Address, formatUnits, zeroAddress } from 'viem'
import { BroadcastListener } from './BroadcastListener'
import { Currency, PriceProvider } from './PriceProvider'

const DEBUG_PRINT = false
const STARTUP_RETRY_ATTEMPTS = 400
const STARTUP_RETRY_INTERVAL = 1000

export type PoolFetcherConfig = {
  customBases?: Type[]
  excludedTokens?: Address[]
  obFlow?: number
  useAllTokenAsBase?: boolean
}

export interface IExtractorClient {
  getCurrentPoolCodes(): PoolCode[]
}

export class ExtractorClient implements IExtractorClient {
  chainId: ChainId
  extractorServer: string
  poolUpdateInterval: number
  requestedPairsUpdateInterval: number
  lastUpdatedTimestamp = 0
  tokenMap: Map<string, Token> = new Map()
  poolCodesMap: Map<string, PoolCode[]> = new Map()
  staticPoolCodes: Map<string, PoolCode[]> = new Map()
  totalPoolNumber = 0
  requestedPairs: Map<string, Set<string>> = new Map()
  fetchPoolsBetweenRequests: Set<string> = new Set()
  dataStateId = 0
  pricer: IncrementalPricer
  debugPrint = false
  public lastProcessedBlock?: number
  public currentGasPrice?: number
  poolWatchingEnabled: boolean
  broadcastUrl: string
  poolWatcherCheckTimeout: number
  poolWatcherCheckInterval: number

  broadcastListener?: BroadcastListener
  priceProvider: PriceProvider
  routerConfig: RouterConfig

  constructor({
    chainId,
    extractorServer,
    poolUpdateInterval,
    requestedPairsUpdateInterval,
    broadcastUrl,
    enablePoolWatching,
    poolWatcherCheckTimeout,
    poolWatcherCheckInterval,
    routerConfig,
    isProd,
    debugPrint = false,
  }: {
    chainId: ChainId
    extractorServer: string
    poolUpdateInterval: number
    requestedPairsUpdateInterval: number
    broadcastUrl: string
    enablePoolWatching: boolean
    poolWatcherCheckTimeout: number
    poolWatcherCheckInterval: number
    routerConfig: RouterConfig
    isProd?: boolean
    debugPrint?: boolean
  }) {
    this.chainId = chainId
    this.extractorServer = extractorServer
    this.poolUpdateInterval = poolUpdateInterval
    this.requestedPairsUpdateInterval = requestedPairsUpdateInterval
    this.poolWatchingEnabled = enablePoolWatching
    this.broadcastUrl = broadcastUrl
    this.poolWatcherCheckTimeout = poolWatcherCheckTimeout
    this.poolWatcherCheckInterval = poolWatcherCheckInterval

    this.chainId = chainId
    this.routerConfig = routerConfig

    this.priceProvider = new PriceProvider(routerConfig, isProd)
    this.priceProvider.setExtractorClient(this)

    this.pricer = new IncrementalPricer(
      STABLES[chainId as keyof typeof STABLES].slice() ?? [],
      STABLES[chainId as keyof typeof STABLES].map((_) => 1),
      1000,
      routerConfig,
    )
    this.debugPrint = debugPrint

    // Add in all the basic tokens first
    for (const token of BASES_TO_CHECK_TRADES_AGAINST[chainId] ?? []) {
      this.tokenMap.set(this.tokenId(token), token)
    }

    // Initialize the static pools and add relevant pools
    for (const p of getStaticPoolCodes(chainId)) {
      const id = this.tokenPairId(p.pool.token0.address, p.pool.token1.address)
      const pl = this.staticPoolCodes.get(id)
      if (pl === undefined) this.staticPoolCodes.set(id, [p])
      else pl.push(p)
    }
  }

  get ready() {
    return (
      this.lastUpdatedTimestamp !== 0 && this.lastProcessedBlock !== undefined
    )
  }

  async start() {
    // Constantly looping functions
    if (!this.poolWatchingEnabled) {
      // extractor can sometimes take a while to start up and start serving requests
      await this.waitExtractorInit()
      this.startPoolPolling()
      logger.info('Pool watching is disabled')
    } else {
      this.broadcastListener = new BroadcastListener({
        topic: this.chainId.toString(),
        url: this.broadcastUrl,
        eventListener: (buffer) => {
          const poolCodesBuffer = new Uint8Array(buffer)

          const { blockNumber, pools, gasPrice } =
            deserializePoolsBinary(poolCodesBuffer)

          this.updateState({
            blockNumber,
            pools,
            gasPrice,
          })
        },
      })
      // Check health of pool watcher
      loopInterval(async () => {
        // If extractor ready and timeout has passed
        if (
          this.ready &&
          Date.now() - this.lastUpdatedTimestamp > this.poolWatcherCheckTimeout
        ) {
          logger.info('Pool watcher out of sync, updating now')
          await this.updatePools()
        }
      }, this.poolWatcherCheckInterval)
    }
    this.updateRequestedPairs()
  }

  private async waitExtractorInit(): Promise<void> {
    for (let i = 0; i < STARTUP_RETRY_ATTEMPTS; i++) {
      const url = `${this.extractorServer}/health`
      try {
        const res = await fetch(url)
        if (res.ok) {
          logger.info('Extractor is available')
          return
        }
        logger.info(`Waiting for extractor to get started: ${i + 1}`)
      } catch (e) {
        logger.info(`Failed to connect to extractor: ${e}`)
      }
      await new Promise((resolve) =>
        setTimeout(resolve, STARTUP_RETRY_INTERVAL),
      )
    }

    throw new Error('Failed to start with extractor server')
  }

  private isBaseToken(token: Type) {
    return (
      BASES_TO_CHECK_TRADES_AGAINST[this.chainId].findIndex((t) =>
        t.equals(token),
      ) >= 0
    )
  }

  // fetch pools for the pair if we didn't do it previously
  private async fetchPoolsBetweenBin(t0: Type, t1: Type) {
    // if (t0.isNative || t1.isNative) return // natives locally is processed wrapped
    let addr0 = this.tokenAddr(t0)
    let addr1 = this.tokenAddr(t1)
    if (addr0 === addr1) return
    if (addr0 > addr1) {
      const addr = addr0
      addr0 = addr1
      addr1 = addr
    }

    // No need to search if they are already base tokens
    if (this.isBaseToken(t0) && this.isBaseToken(t1)) return

    const id = this.tokenPairId(addr0, addr1)
    if (this.poolCodesMap.get(id) !== undefined) return
    if (this.fetchPoolsBetweenRequests.has(id)) return // already fetched
    if (this.requestedPairs.get(addr0)?.has(addr1)) return

    this.fetchPoolsBetweenRequests.add(id)
    try {
      if (this.debugPrint)
        logger.info(
          `${this.extractorServer}/pool-codes-between-bin/${addr0}/${addr1}`,
        )
      const resp = await fetch(
        `${this.extractorServer}/pool-codes-between-bin/${addr0}/${addr1}`,
      )
      this.fetchPoolsBetweenRequests.delete(id)

      if (resp.status !== 200) {
        if (this.debugPrint) logger.info(`Responded: ${resp.status}`)
        return
      }
      const data = new Uint8Array(await resp.arrayBuffer())
      const start = performance.now()
      let pos = 0
      const poolNums: number[] = []
      let allNewPools: PoolCode[] = []
      while (pos < data.byteLength) {
        let { pools, finish } = deserializePoolsBinary(
          data,
          pos,
          (addr: string) => {
            return this.tokenMap.get(addr.toLowerCase())
          },
        )
        pos = finish

        pools = this.filterBurvePools(pools)

        pools.forEach((p) => {
          const t0 = p.pool.token0
          const t1 = p.pool.token1
          const id = this.tokenPairId(t0.address, t1.address)
          const pl = this.poolCodesMap.get(id)
          if (pl === undefined) this.poolCodesMap.set(id, [p])
          else pl.push(p)
        })

        pools.forEach((p) => {
          const t0 = p.pool.token0
          const t1 = p.pool.token1
          this.tokenMap.set(this.tokenId(t0.address), t0 as Token)
          this.tokenMap.set(this.tokenId(t1.address), t1 as Token)

          const id = this.tokenPairId(t0.address, t1.address)
          const pl = this.poolCodesMap.get(id)

          if (pl === undefined) this.poolCodesMap.set(id, [p])
          else {
            if (!pl.find((pc) => p.pool.uniqueID() === pc.pool.uniqueID())) {
              // Only push if the pools doesnt exist
              pl.push(p)
            }
          }
          ++this.totalPoolNumber
        })
        allNewPools = allNewPools.concat(pools)
        poolNums.push(pools.length)
      }

      const timing = Math.round(performance.now() - start)
      logger.info(
        `update: ${poolNums.map((n) => n.toString()).join('+')}/${
          this.totalPoolNumber
        } pools, ${this.tokenMap.size} tokens, prices (${timing}ms cpu time)`,
      )
      this.lastUpdatedTimestamp = Date.now()
      if (this.debugPrint)
        logger.info(`Fetch pool codes between: ${allNewPools.length} pools`)
      return allNewPools
    } catch (e) {
      logger.error(
        `Error /pool-codes-between/${this.tokenAddr(t0)}/${this.tokenAddr(t1)}: ${e}`,
      )
      this.fetchPoolsBetweenRequests.delete(id)
      return
    }
  }

  updateState({
    blockNumber,
    gasPrice,
    pools,
  }: {
    blockNumber: number
    gasPrice: number
    pools: PoolCode[]
  }) {
    const start = performance.now()

    if (blockNumber < (this.lastProcessedBlock ?? 0)) {
      logger.info(
        `Received block number ${blockNumber} is less than last processed block ${this.lastProcessedBlock}`,
      )
      return
    }

    this.lastProcessedBlock = blockNumber
    this.currentGasPrice = gasPrice

    pools = this.filterBurvePools(pools)

    this.poolCodesMap.clear()
    this.totalPoolNumber = pools.length

    pools.forEach((p) => {
      const t0 = p.pool.token0 as Token
      const t1 = p.pool.token1 as Token
      this.tokenMap.set(this.tokenId(t0.address), t0)
      this.tokenMap.set(this.tokenId(t1.address), t1)

      const id = this.tokenPairId(t0.address, t1.address)
      const pl = this.poolCodesMap.get(id)

      if (pl === undefined) {
        this.poolCodesMap.set(id, [p])
      } else {
        pl.push(p)
      }
    })

    // Currently not using incremental pricer
    // const updatedPrices = this.pricer.updatePrices(
    //   pools.map((p) => p.pool),
    //   () =>
    //     Array.from(this.poolCodesMap.values())
    //       .flat()
    //       .map((p) => p.pool),
    // )

    this.lastUpdatedTimestamp = Date.now()

    const timing = Math.round(performance.now() - start)
    logger.info(
      `Update state: ${blockNumber} ${pools.length} pools, ${this.tokenMap.size} tokens, (${timing}ms cpu time)`,
    )
  }

  private startPoolPolling() {
    loopInterval(async () => this.updatePools(), this.poolUpdateInterval)
  }

  async updatePools(): Promise<void> {
    try {
      const url = `${this.extractorServer}/pool-codes-bin?stateId=${this.dataStateId}`
      if (DEBUG_PRINT) logger.info(url)
      const resp = await fetch(url)
      if (resp.status === 200) {
        const data = new Uint8Array(await resp.arrayBuffer())
        const start = performance.now()
        let pos = 0
        const poolNums: number[] = []
        let allNewPools: PoolCode[] = []
        while (pos < data.byteLength) {
          let { pools, blockNumber, gasPrice, extraData, finish } =
            deserializePoolsBinary(data, pos, (addr: string) => {
              return this.tokenMap.get(addr.toLowerCase())
            })
          const { stateId, prevStateId } = extraData as {
            stateId: number
            prevStateId: number
          }

          pos = finish
          this.lastProcessedBlock = blockNumber
          this.currentGasPrice = gasPrice

          if (prevStateId === 0) {
            this.poolCodesMap.clear()
            // this.tokenMap.clear()
            this.totalPoolNumber = 0
          } else if (prevStateId !== this.dataStateId) {
            logger.extractorError(
              `Incorrect router state: ${this.dataStateId} -> ${prevStateId}`,
            )
          }

          pools = this.filterBurvePools(pools)

          pools.forEach((p) => {
            const t0 = p.pool.token0
            const t1 = p.pool.token1
            this.tokenMap.set(this.tokenId(t0.address), t0 as Token)
            this.tokenMap.set(this.tokenId(t1.address), t1 as Token)

            const id = this.tokenPairId(t0.address, t1.address)
            const pl = this.poolCodesMap.get(id)
            if (pl === undefined) {
              this.poolCodesMap.set(id, [p])
              ++this.totalPoolNumber
            } else {
              if (prevStateId !== 0) {
                for (let i = 0; i < pl.length; ++i) {
                  if ((pl[i] as PoolCode).pool.uniqueID() !== p.pool.uniqueID())
                    continue
                  pl[i] = p
                  return
                }
              }
              pl.push(p)
              ++this.totalPoolNumber
            }
          })
          allNewPools = allNewPools.concat(pools)
          poolNums.push(pools.length)
          this.dataStateId = stateId
        }
        // Disabled currently
        // const updatedPrices = this.pricer.updatePrices(
        //   allNewPools.map((p) => p.pool),
        //   () =>
        //     Array.from(this.poolCodesMap.values())
        //       .flat()
        //       .map((p) => p.pool),
        // )
        const timing = Math.round(performance.now() - start)
        logger.info(
          `update: ${poolNums.map((n) => n.toString()).join('+')}/${
            this.totalPoolNumber
          } pools, ${this.tokenMap.size} tokens, (${timing}ms cpu time)`,
        )
        this.lastUpdatedTimestamp = Date.now()
      } else {
        logger.error(`Pool download failed, status=${resp.status}`)
      }
    } catch (e) {
      logger.error(`Pool download failed`, e)
    }
  }

  private async updateRequestedPairs(): Promise<void> {
    try {
      if (this.debugPrint)
        logger.info(`${this.extractorServer}/requested-pairs`)
      const resp = await fetch(`${this.extractorServer}/requested-pairs`)
      if (resp.status === 200) {
        const data = (await resp.json()) as {
          tokens: string[]
          pairs: Record<number, number[]>
        }
        const start = performance.now()
        this.requestedPairs.clear()
        let pairs = 0
        for (const p in data.pairs) {
          const set = data.pairs[p]?.map(
            (n) => data.tokens[n] as string,
          ) as string[]
          this.requestedPairs.set(data.tokens[p] as string, new Set(set))
          pairs += set.length
        }
        logger.info(
          `requested pairs update: ${pairs} pairs (${Math.round(
            performance.now() - start,
          )}ms cpu time)`,
        )
        this.lastUpdatedTimestamp = Date.now()
      } else {
        logger.error(`Request pairs download failed, status=${resp.status}`)
      }
    } catch (e) {
      logger.error(`Pool download failed requestedPairs, ${e}`)
    }
    // Schedule after this ends, better than setInterval
    setTimeout(
      () => this.updateRequestedPairs(),
      this.requestedPairsUpdateInterval,
    )
  }

  getKnownPoolsForTokens(
    t0: Type,
    t1: Type,
    config?: PoolFetcherConfig,
  ): {
    pools: Map<string, PoolCode>
    poolsArray: PoolCode<RPool>[]
  } {
    this.fetchPoolsBetweenBin(t0, t1)
    const tokens = this._getTokenListSorted(t0, t1, config)
    const pools: Map<string, PoolCode> = new Map()

    if (config?.useAllTokenAsBase) {
      for (const poolCodes of this.poolCodesMap.values()) {
        for (const pc of poolCodes) {
          pools.set(pc.pool.uniqueID(), pc)
        }
      }
      return { pools, poolsArray: Array.from(pools.values()) }
    }

    for (const [t0, t1] of combinePairs(tokens)) {
      const tokenId = this.tokenPairId(t0, t1)
      const pairPools = this.poolCodesMap.get(tokenId)
      if (pairPools !== undefined) {
        for (const p of pairPools) {
          pools.set(p.pool.uniqueID(), p)
        }
      }

      const staticPools = this.staticPoolCodes.get(tokenId)
      if (staticPools !== undefined) {
        for (const p of staticPools) {
          pools.set(p.pool.uniqueID(), p)
        }
      }
    }

    const poolsArray = Array.from(pools.values())
    return { pools, poolsArray }
  }

  private shouldKeepBurvePool(
    pc: PoolCode,
    closureIdsToKeep: Set<number>,
    multiPoolBlacklists: AddressMap<Set<number>>,
    prices: Record<string, number>,
    minLiquidityUSD: number,
  ): boolean {
    if (!(pc instanceof BurvePoolCode)) {
      return true
    }

    const cid = pc.pool.cid

    if (closureIdsToKeep.has(cid)) {
      return true
    }
    if (multiPoolBlacklists.get(pc.pool.multiPool.metadata.address)?.has(cid)) {
      return false
    }

    // TODO temporary fix
    if ((pc.pool.closure.cid & 16) > 0) {
      return false
    }

    const multiPool = pc.pool.multiPool

    if (
      !pc.pool.closure.balances.every((b, index) => {
        if (b === 0n) return true
        const token = multiPool.metadata.tokens[index]
        const price = prices[token.address.toLowerCase()]
        if (!price || price === 0) return false
        const liquidityUSD =
          Number.parseFloat(
            formatUnits(
              multiPool.adjustor.toReal(token, b, false),
              token.decimals,
            ),
          ) * price
        return liquidityUSD >= minLiquidityUSD
      })
    ) {
      return false
    }

    closureIdsToKeep.add(cid)

    return true
  }

  private filterBurvePools(pools: PoolCode[]): PoolCode[] {
    const prices = this.priceProvider.prices[Currency.USD]

    const closureIdsToKeep = new Set<number>()
    const minLiquidityUSD =
      this.routerConfig.poolLiquidityFilter.minLiquidityUSD
    const multiPoolBlacklists = new AddressMap<Set<number>>()

    // If prices are not available, treat all Burve pools as having insufficient liquidity
    // This prevents them from being included in routes that might later fail

    if (!prices || Object.keys(prices).length === 0) {
      return pools.filter((pc) => !(pc instanceof BurvePoolCode))
    }

    const filtered = pools.filter((pc) => {
      const shouldKeep = this.shouldKeepBurvePool(
        pc,
        closureIdsToKeep,
        multiPoolBlacklists,
        prices,
        minLiquidityUSD,
      )

      if (pc instanceof BurvePoolCode && !shouldKeep) {
        if (!multiPoolBlacklists.has(pc.pool.multiPool.metadata.address)) {
          multiPoolBlacklists.set(pc.pool.multiPool.metadata.address, new Set())
        }
        multiPoolBlacklists
          .get(pc.pool.multiPool.metadata.address)!
          .add(pc.pool.closure.cid)
      }

      return shouldKeep
    })

    // Ensure all instances of the same multipool have consistent blacklists
    // Important for pools that weren't filtered but share a multipool with filtered pools
    pools.forEach((pc) => {
      if (
        pc instanceof BurvePoolCode &&
        multiPoolBlacklists.has(pc.pool.multiPool.metadata.address)
      ) {
        pc.pool.multiPool.blackListedClosures = multiPoolBlacklists.get(
          pc.pool.multiPool.metadata.address,
        )!
      }
    })

    return filtered
  }

  getKnownToken(addr: string): Type | undefined {
    const addrL = addr.toLowerCase()
    if (addrL === zeroAddress) return Native.onChain(this.chainId)
    return this.tokenMap.get(addrL)
  }

  getToken(addr: string): Type | Promise<Type | undefined> {
    const token = this.getKnownToken(addr)
    if (token !== undefined) return token
    return this.fetchToken(addr)
  }

  private async fetchToken(addr: string): Promise<Token | undefined> {
    try {
      // Ignore if it is the old native address
      if (addr.toLowerCase() === '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee')
        return
      if (this.debugPrint) logger.info(`${this.extractorServer}/token/${addr}`)
      const resp = await fetch(`${this.extractorServer}/token/${addr}`)
      if (resp.status === 422) return // token don't exist
      if (resp.status !== 200) {
        if (this.debugPrint) logger.info(`Responded: ${resp.status}`)
        throw new Error(`Extractor server error ${resp.status}`)
      }
      const data = (await resp.json()) as Token
      logger.info('New token fetched', data)
      return new Token(data)
    } catch (e) {
      logger.error(`Error /token/${addr}: ${e}`)
      return
    }
  }

  private _getTokenListSorted(
    t0: Type,
    t1: Type,
    config?: PoolFetcherConfig,
  ): Type[] {
    const common =
      config?.customBases || BASES_TO_CHECK_TRADES_AGAINST[this.chainId] || []

    const excludeSet = new Set<Address>(
      (config?.excludedTokens || []).map(toLowerCaseAddress),
    )

    const initialTokens = [
      Native.onChain(this.chainId),
      t0.wrapped,
      t1.wrapped,
      ...common,
    ]

    const filteredTokens = initialTokens.filter(
      (token) => !excludeSet.has(this.tokenId(token) as Address),
    )

    // Sort and deduplicate as before
    const tokensSorted = filteredTokens.sort((t0, t1) =>
      this.tokenId(t0) < this.tokenId(t1) ? -1 : 1,
    )

    const tokensUnique: Type[] = []
    tokensSorted.forEach((t) => {
      if (tokensUnique.length === 0) tokensUnique.push(t)
      else if (
        this.tokenId(tokensUnique[tokensUnique.length - 1]) !== this.tokenId(t)
      )
        tokensUnique.push(t)
    })

    return tokensUnique
  }

  getCurrentPoolCodes(): PoolCode[] {
    const poolCodes = Array.from(this.poolCodesMap.values()).flat()
    const staticPoolCodes = Array.from(this.staticPoolCodes.values()).flat()
    return poolCodes.concat(staticPoolCodes)
  }

  getLiquidityProviders(): ChainLiquidityProviders[] {
    const poolCodes = this.getCurrentPoolCodes()

    const liquidityProviders = new Set(
      poolCodes.map((poolCode) => poolCode.liquidityProvider),
    )

    return [...liquidityProviders]
  }

  getPrice(address: Address) {
    return this.pricer.prices[address]
  }

  getPriceReasoning(address: Address) {
    return this.pricer.reasoning(address)
  }

  getPrices() {
    return this.pricer.prices
  }

  // Only used for fetching pools for tokens, dont use this for anything else
  tokenAddr(t: Type) {
    return t.isNative ? WNATIVE_ADDRESS[this.chainId] : t.address
  }

  tokenId(t: string | Type) {
    if (typeof t === 'string') return t.toLowerCase()
    if (t.isNative) return zeroAddress
    return t.address.toLowerCase()
  }

  tokenPairId(t0: string | Type, t1: string | Type) {
    const id0 = this.tokenId(t0)
    const id1 = this.tokenId(t1)
    return id0 < id1 ? id0 + id1 : id1 + id0
  }
}
