import {
  AddressMap,
  multicallWithBlock,
  reliableFetchJson,
  safeErrorStr,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { z, zAddress } from '@oogabooga/core/zod'
import { BurvePoolCode, type Token } from '@oogabooga/graph'
import {
  type BurveBalances,
  type Closure,
  DecimalAdjustor,
  type MAX_TOKENS,
  MIN_CLOSURE_ID,
  MultiPool,
} from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  type DecodeEventLogReturnType,
  decodeEventLog,
  erc4626Abi,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler'
import { iDolomiteMarginAbi } from './abi/IDolomiteMarginAbi'
import {
  iBurveMultiEventsAbi,
  iDolomiteEventsAbi,
} from './abi/iBurveMultiEventsAbi'
import { iBurveMultiSimplexAbi } from './abi/iBurveMultiSimplexAbi'
import { vaultFacetAbi } from './abi/vaultFacetAbi'
import type { FactoryBurve, MultiPoolMetadataWithBlock } from './types'
import { isSingleTokenClosure, maxClosureId } from './utils'

const X128 = 2n ** 128n

export class BurveExtractor {
  readonly logPrefix = 'Burve:'
  readonly client: PublicClient
  readonly factory: FactoryBurve
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  private readonly memoryProfiler = new MemoryProfiler('BurveExtractor')

  multiPoolMetadatas: MultiPoolMetadataWithBlock[] = []
  multiPools: AddressMap<MultiPool> = new AddressMap()

  started = false

  constructor(
    client: PublicClient,
    factory: FactoryBurve,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client
    this.factory = factory
    this.logFilter = logFilter
    this.tokenManager = tokenManager

    logFilter.addFilter(
      [...iBurveMultiEventsAbi, ...iDolomiteEventsAbi],
      (logs) => {
        if (!logs) {
          logger.warning(
            `${this.logPrefix} Log collecting failed. Pools refetching`,
          )
          return this.updateBurveState()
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
          `${this.logPrefix}: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
        )
      },
    )
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning(`${this.logPrefix}: Log blockNumber is null`, { log })
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: [...iBurveMultiEventsAbi, ...iDolomiteEventsAbi],
      data: log.data,
      topics: log.topics,
    })

    if (log.removed) {
      this.updateBurveState()
      return 'eventRemoved'
    }

    let eventType: EventType

    switch (eventName) {
      case 'NewClosureBalances': {
        eventType = this.handleNewClosureBalances(log.address, args)
        break
      }
      case 'EdgeFeeSet': {
        eventType = this.handleEdgeFeeSet(log.address, args)
        break
      }
      case 'SimplexFeesSet': {
        const multiPool: MultiPool | undefined = this.multiPools.get(
          log.address,
        )

        if (!multiPool) {
          eventType = 'eventIgnore'
          break
        }

        this.handleSimplexFeesSet(multiPool, log.blockNumber)

        eventType = 'eventKnown'
        break
      }
      case 'EfficiencyFactorChanged': {
        eventType = this.handleEfficiencyFactorChanged(log.address, args)
        break
      }
      case 'LogDeposit': {
        eventType = this.handleDolomiteLogDeposit(log.address, args)
        break
      }
      case 'LogWithdraw': {
        eventType = this.handleDolomiteLogWithdraw(log.address, args)

        break
      }
      default: {
        eventType = 'eventUnknown'
        break
      }
    }

    return eventType
  }

  private async getPoolsMetadata(): Promise<MultiPoolMetadataWithBlock[]> {
    const filterTokens = (item: {
      address: Address
      tokens: (Token | undefined)[]
    }): item is { address: Address; tokens: Token[] } => {
      return !item.tokens.some((t) => !t)
    }

    invariant(
      this.client.chain,
      `${this.logPrefix} Client chain id not defined`,
    )

    const [err, addresses] = await reliableFetchJson(
      z.array(zAddress),
      new Request(
        `${this.factory.poolMetadataEndpoint}?chainId=${this.client.chain.id}`,
      ),
    )

    if (err) {
      logger.error(`${this.logPrefix} Error fetching pool metadata`, err)
      return []
    }

    const [tokensErr, tokensResult] = await safeTry(
      multicallWithBlock(this.client, {
        allowFailure: false,
        contracts: addresses.map((address) => {
          return {
            address,
            abi: iBurveMultiSimplexAbi,
            functionName: 'getTokens',
          } as const
        }),
      }),
    )
    if (tokensErr) {
      logger.error(`${this.logPrefix} Error fetching pool tokens`, tokensErr)
      return []
    }

    const { blockNumber, results: tokensData } = tokensResult

    const multiPoolMetadatas = await Promise.all(
      tokensData.map(async (tokens, index) => ({
        address: addresses[index],
        tokens: await Promise.all(
          tokens.map((t) => this.tokenManager.findToken(t)),
        ),
      })),
    )

    const validatedMultiPoolMetadatas = multiPoolMetadatas
      .filter(filterTokens)
      .map(({ address, tokens }) => ({
        address,
        tokens: tokens.map((t) => t.toRToken),
        blockNumber,
      }))

    const vaultsResponse = await Promise.all(
      validatedMultiPoolMetadatas.map(async (metadata) => {
        const [err, vaults] = await this.getVaults({ ...metadata, blockNumber })

        if (err) {
          logger.error(
            `${this.logPrefix} Error fetching vaults for ${metadata.address}`,
            err,
          )
          return undefined
        }

        return { ...metadata, vaults: vaults! }
      }),
    )

    return vaultsResponse.filter(
      (
        m: MultiPoolMetadataWithBlock | undefined,
      ): m is MultiPoolMetadataWithBlock => !!m,
    )
  }

  private async updateBurveState() {
    this.multiPoolMetadatas = await this.getPoolsMetadata()

    return Promise.all(
      this.multiPoolMetadatas.map((metadata) =>
        this.queryOnChainData(metadata),
      ),
    )
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.updateBurveState()

    this.started = true

    logger.info(
      `${this.logPrefix} is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) `,
    )
  }
  private async getEdgeFees(poolsMetadata: MultiPoolMetadataWithBlock) {
    const [err, res] = await safeTry(
      this.client.multicall({
        allowFailure: false,
        blockNumber: poolsMetadata.blockNumber,
        contracts: poolsMetadata.tokens.flatMap((_, i) =>
          poolsMetadata.tokens.map((_, j) => {
            return {
              abi: iBurveMultiSimplexAbi,
              address: poolsMetadata.address,
              functionName: 'getEdgeFee',
              args: [i, j],
            } as const
          }),
        ),
      }),
    )

    if (err) {
      return safeErrorStr(err.message)
    }

    const allEdgeFees: number[][] = Array(poolsMetadata.tokens.length)
      .fill(null)
      .map(() => Array(poolsMetadata.tokens.length).fill(0))

    poolsMetadata.tokens.forEach((_, i) => {
      poolsMetadata.tokens.forEach((_, j) => {
        allEdgeFees[i][j] =
          Number(res[i * poolsMetadata.tokens.length + j]) / Number(X128)
      })
    })

    return safeResult(allEdgeFees)
  }

  private async getEss(poolMetadata: MultiPoolMetadataWithBlock) {
    const [err, result] = await safeTry(
      this.client.readContract({
        abi: iBurveMultiSimplexAbi,
        address: poolMetadata.address,
        functionName: 'getEsX128',
      }),
    )

    if (err) {
      return safeErrorStr(err.message)
    }

    return safeResult(result.map((metadataEsX128) => metadataEsX128 / X128))
  }

  private async getVaults(
    poolMetadata: Omit<MultiPoolMetadataWithBlock, 'vaults'>,
  ) {
    // Fetch vault addresses
    const [err, results] = await safeTry(
      this.client.multicall({
        allowFailure: false,
        blockNumber: poolMetadata.blockNumber,
        contracts: poolMetadata.tokens.map((token) => {
          return {
            abi: vaultFacetAbi,
            address: poolMetadata.address,
            functionName: 'viewVaults',
            args: [token.address],
          } as const
        }),
      }),
    )

    if (err) {
      return safeErrorStr(err.message)
    }

    const vaultAddresses = results.map(([active, _backup]) => active)
    const [dolomiteMarketIdsErr, dolomiteMarketIdsResults] = await safeTry(
      Promise.all(
        poolMetadata.tokens.map((t) => {
          if (isAddressEqual(t.address, this.factory.meadAddress)) {
            return 0n
          }

          return this.client.readContract({
            blockNumber: poolMetadata.blockNumber,
            abi: iDolomiteMarginAbi,
            address: this.factory.dolomiteMarginAddress,
            functionName: 'getMarketIdByTokenAddress',
            args: [t.address],
          })
        }),
      ),
    )

    const [totalAssetsErr, totalAssetsResults] = await safeTry(
      this.client.multicall({
        allowFailure: false,
        blockNumber: poolMetadata.blockNumber,
        contracts: vaultAddresses.map((vault) => {
          return {
            address: vault,
            abi: erc4626Abi,
            functionName: 'totalAssets',
          } as const
        }),
      }),
    )

    if (totalAssetsErr || dolomiteMarketIdsErr) {
      return safeErrorStr('Error fetching vault metadata')
    }

    const vaultsMetadata = vaultAddresses.map((address, idx) => ({
      address,
      totalAssets: totalAssetsResults[idx],
      dolomiteMarketId: dolomiteMarketIdsResults[idx],
      hasWithdrawLimit: !isAddressEqual(
        poolMetadata.tokens[idx]!.address,
        this.factory.meadAddress,
      ),
    }))

    return safeResult(vaultsMetadata)
  }

  private async getClosures(poolMetadata: MultiPoolMetadataWithBlock) {
    const allClosures = []

    const closureIds: number[] = _.range(
      MIN_CLOSURE_ID,
      maxClosureId(poolMetadata.tokens.length),
    )
      .toArray()
      .filter((cid) => !isSingleTokenClosure(cid))

    const [err, results] = await safeTry(
      this.client.multicall({
        allowFailure: false,
        blockNumber: poolMetadata.blockNumber,
        contracts: closureIds.map((closureId) => {
          return {
            abi: iBurveMultiSimplexAbi,
            address: poolMetadata.address,
            functionName: 'getClosureValue',
            args: [closureId],
          } as const
        }),
      }),
    )

    if (err) {
      return safeErrorStr(err.message)
    }

    allClosures.push(
      ...results.map((data, index) => {
        return {
          cid: closureIds[index],
          balances: [...data[2]] as bigint[] & { length: typeof MAX_TOKENS },
          target: data[1] / X128,
          pool: poolMetadata.address,
        }
      }),
    )

    return safeResult(allClosures)
  }

  /*
   * commented until there is a way to dynamically fetch the type of an Adjustor.
   * TEMP: this extractor will be using only DecimalAdjustors
   *  */
  // private async getAdjustors(
  //   poolsMetadata: MultiPoolMetadata[],
  // ): Promise<any[]> {
  //   const results = await this.client.multicall({
  //     allowFailure: false,
  //     contracts: poolsMetadata.map((metadata) => {
  //       return {
  //         abi: iBurveMultiSimplexAbi,
  //         address: metadata.address,
  //         functionName: 'getAdjustor',
  //       } as const
  //     }),
  //   })

  //   return results
  // }

  private async queryOnChainData(
    poolMetadataWithBlock: MultiPoolMetadataWithBlock,
  ) {
    const [
      [allEsErr, allEs],
      [allEdgeFeesErr, allEdgeFees],
      [allClosuresDataErr, allClosuresData],
    ] = await Promise.all([
      this.getEss(poolMetadataWithBlock),
      this.getEdgeFees(poolMetadataWithBlock),
      this.getClosures(poolMetadataWithBlock),
    ])

    if (allEsErr || allEdgeFeesErr || allClosuresDataErr) {
      logger.error(
        `${this.logPrefix} Error fetching on chain data`,
        allEsErr || allEdgeFeesErr || allClosuresDataErr,
      )
      return safeErrorStr('Error fetching on chain data')
    }

    const es = allEs!
    const edgeFees = allEdgeFees!
    const decimalAdjustor = new DecimalAdjustor()

    const multiPool: MultiPool = new MultiPool({
      metadata: poolMetadataWithBlock,
      adjustor: decimalAdjustor,
      es,
      taxes: edgeFees,
      closures: allClosuresData!,
    })
    this.multiPools.set(multiPool.metadata.address, multiPool)
  }

  getCurrentPoolCodes(): BurvePoolCode[] {
    const poolCodes: BurvePoolCode[] = []

    for (const multiPool of this.multiPools.values()) {
      const burveRPools = multiPool.createBurveRPools()
      for (const burveRPool of burveRPools) {
        poolCodes.push(new BurvePoolCode(burveRPool))
      }
    }

    return poolCodes
  }

  isStarted(): boolean {
    return this.started
  }

  private handleNewClosureBalances(
    address: Address,
    args: Extract<
      DecodeEventLogReturnType<typeof iBurveMultiEventsAbi>,
      { eventName: 'NewClosureBalances' }
    >['args'],
  ): EventType {
    const multiPool: MultiPool | undefined = this.multiPools.get(address)

    if (!multiPool) {
      return 'eventIgnore'
    }

    const { cid, targetX128, balances } = args

    const closure: Closure | undefined = multiPool.getClosure(cid)
    if (!closure) {
      return 'eventIgnore'
    }

    closure.target = targetX128 / X128
    closure.balances = [...balances] as BurveBalances

    return 'eventKnown'
  }

  private handleEdgeFeeSet(
    address: Address,
    args: Extract<
      DecodeEventLogReturnType<typeof iBurveMultiEventsAbi>,
      { eventName: 'EdgeFeeSet' }
    >['args'],
  ): EventType {
    const multiPool: MultiPool | undefined = this.multiPools.get(address)

    if (!multiPool) {
      return 'eventIgnore'
    }

    multiPool.taxes[args.i]![args.j] = Number(args.edgeFeeX128 / X128)

    return 'eventKnown'
  }

  private async handleSimplexFeesSet(
    multiPool: MultiPool,
    blockNumber: bigint,
  ): Promise<EventType> {
    const [err, edgeFees] = await this.getEdgeFees({
      ...multiPool.metadata,
      blockNumber,
    })

    if (err !== undefined) return 'eventIgnore'

    multiPool.taxes = edgeFees

    return 'eventKnown'
  }

  private handleEfficiencyFactorChanged(
    address: Address,
    args: Extract<
      DecodeEventLogReturnType<typeof iBurveMultiEventsAbi>,
      { eventName: 'EfficiencyFactorChanged' }
    >['args'],
  ): EventType {
    const multiPool: MultiPool | undefined = this.multiPools.get(address)

    if (!multiPool) return 'eventIgnore'

    const idx: number = multiPool.getIdx(args.token)
    if (idx === -1) {
      return 'eventIgnore'
    }

    multiPool.es[idx] = args.toEsX128 / X128

    return 'eventKnown'
  }

  private handleDolomiteLogWithdraw(
    address: Address,
    args: Extract<
      DecodeEventLogReturnType<typeof iDolomiteEventsAbi>,
      { eventName: 'LogWithdraw' }
    >['args'],
  ): EventType {
    if (!isAddressEqual(address, this.factory.dolomiteMarginAddress)) {
      return 'eventIgnore'
    }

    const { update, market } = args

    for (const multiPool of this.multiPools.values()) {
      const vaultIdx: number = multiPool.getVaultIdxByDolomiteMarketId(market)
      if (vaultIdx === -1) {
        continue
      }
      multiPool.metadata.vaults[vaultIdx].totalAssets -= update.deltaWei.value
    }

    return 'eventKnown'
  }

  private handleDolomiteLogDeposit(
    address: Address,
    args: Extract<
      DecodeEventLogReturnType<typeof iDolomiteEventsAbi>,
      { eventName: 'LogDeposit' }
    >['args'],
  ): EventType {
    if (!isAddressEqual(address, this.factory.dolomiteMarginAddress)) {
      return 'eventIgnore'
    }

    const { update, market } = args

    for (const multiPool of this.multiPools.values()) {
      const vaultIdx: number = multiPool.getVaultIdxByDolomiteMarketId(market)
      if (vaultIdx === -1) {
        continue
      }
      multiPool.metadata.vaults[vaultIdx].totalAssets += update.deltaWei.value
    }

    return 'eventKnown'
  }

  getMemoryUsage() {
    const poolCount = this.multiPools.size
    const metadataCount = this.multiPoolMetadatas.length
    const totalClosures = Array.from(this.multiPools.values()).reduce(
      (sum, pool) => sum + pool.closures.size,
      0,
    )

    return this.memoryProfiler.getMemoryUsage(poolCount, {
      metadataCount,
      totalClosures,
    })
  }

  getDetailedMemoryAnalysis() {
    const totalTokens = Array.from(this.multiPools.values()).reduce(
      (sum, pool) => sum + pool.metadata.tokens.length,
      0,
    )

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.multiPools.size,
      { active: this.multiPools.size },
      {
        metadataCount: this.multiPoolMetadatas.length,
        totalTokens,
        totalClosures: Array.from(this.multiPools.values()).reduce(
          (sum, pool) => sum + pool.closures.size,
          0,
        ),
        started: this.started,
      },
    )
  }

  takeMemorySnapshot(label: string) {
    return this.memoryProfiler.takeMemorySnapshot(label)
  }

  getMemorySnapshots() {
    return this.memoryProfiler.getMemorySnapshots()
  }
}
