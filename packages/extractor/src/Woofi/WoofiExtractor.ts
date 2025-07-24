import { AddressMap, loopInterval, reliableFetchJson } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph/currency'
import { WooFiPoolCode } from '@oogabooga/graph/router'
import { WoofiPoolCore } from '@oogabooga/graph/tines'
import type { EventType } from 'src/Bex/types.js'
import {
  type Address,
  decodeEventLog,
  getAddress,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { IExtractor } from '../IExtractor.js'
import type { LogFilter2 } from '../LogFilter2.js'
import type { TokenManager } from '../TokenManager.js'
import { PoolABI } from './abi/PoolAbi.js'
import { type WoofiApiResponse, woofiApiResponseSchema } from './schema.js'
import type { FactoryWoofi, WOOFiTokenState } from './types.js'
import { WoofiEventsAbi } from './WoofiEvents.js'

export class WoofiExtractor implements IExtractor<WooFiPoolCode> {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly factory: FactoryWoofi
  readonly tokenState: AddressMap<WOOFiTokenState> = new AddressMap()
  readonly logFilter: LogFilter2

  public started = false
  public lastUpdateTime = 0
  public initialSyncBlock: number | null = null

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factory: FactoryWoofi,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.tokenManager = tokenManager
    this.factory = factory
    this.logFilter = logFilter

    logFilter.addFilter(WoofiEventsAbi, (logs?: Log[]) => {
      if (!logs) {
        logger.warning(
          'Woofi Extractor: Log collecting failed. Pools refetching',
        )
        return this.fetchLatestPools()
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

      const blockNumber = Number(logs[logs.length - 1].blockNumber) ?? undefined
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
        `Woofi Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })

    // Start polling for pool state updates
    this.startPolling()
  }

  private async getReservesForTokens(
    tokenAddresses: Address[],
  ): Promise<Map<Address, bigint>> {
    const reserves = await this.client.multicall({
      allowFailure: false,
      contracts: tokenAddresses.map((tokenAddress) => ({
        address: this.factory.pool,
        abi: PoolABI,
        functionName: 'tokenInfos',
        args: [getAddress(tokenAddress)],
      })),
    })

    const reserveMap = new AddressMap<bigint>()
    tokenAddresses.forEach((tokenAddress, index) => {
      const result = reserves[index] as bigint[] | undefined
      reserveMap.set(tokenAddress, result?.[0] ?? 0n)
    })

    return reserveMap
  }

  private startPolling() {
    loopInterval(async () => {
      if (!this.started) return

      await this.pollPoolStates()
    }, this.factory.woofiPollingInterval)
  }

  private async pollPoolStates() {
    try {
      const [error, response] = await reliableFetchJson(
        woofiApiResponseSchema,
        new Request(this.factory.woofiApiEndpoint),
      )

      if (error) {
        logger.warning('Woofi Extractor: Failed to fetch pool states', error)
        return
      }

      if (response) {
        await this.updatePoolStatesFromApi(response)
      }
    } catch (err) {
      logger.error('Woofi Extractor: Error polling pool states', err)
    }
  }

  private async updatePoolStatesFromApi(apiResponse: WoofiApiResponse) {
    const { pool_states, block_number } = apiResponse.data

    // Only query reserves on first run (when initialSyncBlock is null)
    let reserveMap: AddressMap<bigint> | null = null
    if (this.initialSyncBlock === null) {
      const tokenAddresses = Object.keys(pool_states).map(getAddress)
      reserveMap = await this.getReservesForTokens(tokenAddresses)
    }

    for (const [tokenAddress, poolData] of Object.entries(pool_states)) {
      const address = getAddress(tokenAddress)
      const token = await this.tokenManager.findToken(address)

      if (!token) {
        logger.warning(`Woofi Extractor: Unknown token ${tokenAddress}`)
        continue
      }

      const data: WOOFiTokenState = {
        token,
        router: this.factory.router,
        price: BigInt(poolData.price),
        spread: BigInt(poolData.spread),
        coeff: BigInt(poolData.coeff),
        woFeasible: poolData.wo_feasible,
        reserve:
          reserveMap?.get(address) ??
          this.tokenState.get(address)?.reserve ??
          0n,
        feeRate: BigInt(poolData.fee_rate),
        maxGamma: BigInt(poolData.max_gamma),
        maxNotionalSwap: BigInt(poolData.max_notional_swap),
        capBal: BigInt(poolData.cap_bal),
      }

      this.tokenState.set(address, data)
    }

    this.lastUpdateTime = Date.now()
    this.initialSyncBlock = block_number
    logger.info(
      `Woofi Extractor: Updated ${Object.keys(pool_states).length} token states from API`,
    )
  }

  public validateApiPoolState = (poolData: {
    fee_rate: number
    max_gamma: number
    max_notional_swap: number
    cap_bal: number
    price: number
    spread: number
    coeff: number
    wo_feasible: boolean
  }) => {
    if (poolData.price === 0) {
      return false
    }
    return true
  }

  async start() {
    const startTime = performance.now()

    await this.addPoolsFromFactory()

    logger.extractorInfo(
      `Woofi Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms)`,
    )
    this.started = true
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('Woofi Extractor: Log blockNumber is null', { log })
      return 'eventIgnore'
    }

    //if the block number on the log is lower than the initial sync block, ignore the log
    if (this.initialSyncBlock && log.blockNumber < this.initialSyncBlock) {
      logger.info(
        `Woofi Extractor: Ignoring log ${log.transactionHash} at block ${log.blockNumber} because it's before the initial sync block ${this.initialSyncBlock}`,
      )
      return 'eventIgnore'
    }

    if (!isAddressEqual(log.address, this.factory.pool)) {
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: WoofiEventsAbi,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'WooSwap': {
        const { fromToken, toToken, fromAmount, toAmount, swapFee } = args

        // Get token states for both tokens involved in the swap
        const fromTokenState = this.tokenState.get(fromToken)
        const toTokenState = this.tokenState.get(toToken)

        if (!fromTokenState || !toTokenState) {
          logger.warning('Woofi Extractor: Unknown tokens in WooSwap event', {
            fromToken,
            toToken,
          })
          return 'eventIgnore'
        }

        if (log.removed) {
          // Handle reverted transaction - reverse the reserve changes
          this.updateTokenReserve(fromTokenState, fromAmount, swapFee, true)
          this.updateTokenReserve(toTokenState, toAmount, 0n, false)
          return 'eventRemoved'
        }

        // Handle successful swap
        this.updateTokenReserve(fromTokenState, fromAmount, swapFee, false)
        this.updateTokenReserve(toTokenState, toAmount, 0n, true)

        return 'eventKnown'
      }
      default:
        return 'eventUnknown'
    }
  }

  private updateTokenReserve(
    tokenState: WOOFiTokenState,
    amount: bigint,
    fee: bigint,
    isIncoming: boolean,
  ) {
    if (isIncoming) {
      // Token is being added to the pool (incoming)
      tokenState.reserve = tokenState.reserve + amount
    } else {
      // Token is being removed from the pool (outgoing)
      tokenState.reserve = tokenState.reserve - amount - fee
    }
  }

  /**
   * Update the reserve for a specific token
   */
  updateTokenReserveByAddress(
    tokenAddress: Address,
    amount: bigint,
    fee: bigint,
    isIncoming: boolean,
  ): boolean {
    const tokenState = this.tokenState.get(tokenAddress)
    if (!tokenState) {
      return false
    }

    this.updateTokenReserve(tokenState, amount, fee, isIncoming)
    return true
  }

  private async addPoolsFromFactory() {
    // Initial fetch from API to populate token states
    await this.initialFetchFromApi()
  }

  private async initialFetchFromApi() {
    try {
      const [error, response] = await reliableFetchJson(
        woofiApiResponseSchema,
        new Request(this.factory.woofiApiEndpoint),
      )

      if (error) {
        logger.warning(
          'Woofi Extractor: Failed to fetch initial pool states',
          error,
        )
        return
      }

      if (response) {
        await this.createTokenStatesFromApi(response)
      }
    } catch (err) {
      logger.error('Woofi Extractor: Error fetching initial pool states', err)
    }
  }

  private async createTokenStatesFromApi(apiResponse: WoofiApiResponse) {
    const { pool_states } = apiResponse.data

    for (const [tokenAddress, poolData] of Object.entries(pool_states)) {
      const address = getAddress(tokenAddress)
      const token = await this.tokenManager.findToken(address)

      if (!token) {
        logger.warning(`Woofi Extractor: Unknown token ${tokenAddress}`)
        continue
      }

      const tokenState: WOOFiTokenState = {
        token,
        router: this.factory.router,
        price: BigInt(poolData.price),
        spread: BigInt(poolData.spread),
        coeff: BigInt(poolData.coeff),
        woFeasible: poolData.wo_feasible,
        reserve: 0n, // Will be updated from events
        feeRate: BigInt(poolData.fee_rate),
        maxGamma: BigInt(poolData.max_gamma),
        maxNotionalSwap: BigInt(poolData.max_notional_swap),
        capBal: BigInt(poolData.cap_bal),
      }

      this.tokenState.set(address, tokenState)
    }

    this.lastUpdateTime = Date.now()
    logger.info(
      `Woofi Extractor: Created ${this.tokenState.size} token states from API. Watching 1 pool`,
    )
  }

  private async fetchLatestPools() {
    // Refresh token states from API
    await this.pollPoolStates()
  }

  getPoolsBetweenTokenSets(_tokensUnique1: Token[], _tokensUnique2: Token[]) {
    //first check if the tokens exist in state
    const token0State = this.tokenState.get(_tokensUnique1[0].address)
    const token1State = this.tokenState.get(_tokensUnique2[0].address)

    if (!token0State || !token1State) {
      return { prefetched: [], fetching: [] }
    }

    // Convert Token to RToken for compatibility with WooFiCore
    const tokenStates = [
      { ...token0State, token: token0State.token.toRToken },
      { ...token1State, token: token1State.token.toRToken },
    ]

    const wooFiCore = new WoofiPoolCore(
      this.factory.pool,
      this.factory.router,
      this.factory.quoteToken,
      this.factory.feeReceiver,
      tokenStates,
    )

    const wooFiRPools = wooFiCore.createRPool()
    if (wooFiRPools.length === 0) {
      return { prefetched: [], fetching: [] }
    }

    return { prefetched: [new WooFiPoolCode(wooFiRPools[0])], fetching: [] }
  }

  getCurrentPoolCodes(): WooFiPoolCode[] {
    if (
      Date.now() - this.lastUpdateTime * 1000 >
      this.factory.woofiAcceptableStaleness
    ) {
      logger.warning(
        'Woofi Extractor: Token states are stale, skipping pool code creation',
      )
      return []
    }

    // Convert token states to array for getPoolCodesForRouter
    const tokenStates = Array.from(this.tokenState.values())

    return this.getPoolCodesForRouter(this.factory.router, tokenStates)
  }

  getPoolCodesForRouter(
    router: Address,
    tokenStates: WOOFiTokenState[],
  ): WooFiPoolCode[] {
    // Convert Token to RToken for compatibility with WooFiCore
    const convertedTokenStates = tokenStates.map((state) => ({
      ...state,
      token: state.token.toRToken,
    }))

    const wooFiCore = new WoofiPoolCore(
      this.factory.pool,
      router,
      this.factory.quoteToken,
      this.factory.feeReceiver,
      convertedTokenStates,
    )

    return wooFiCore
      .createRPool()
      .map((wooFiRPool) => new WooFiPoolCode(wooFiRPool))
  }

  isStarted() {
    return this.started
  }
}
