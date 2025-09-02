import { AddressMap, loopInterval, multicallWithBlock } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { HyperBeatStablePoolCode, type Token } from '@oogabooga/graph'
import { HyperBeatUSDTVaultRPool } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  getAddress,
  isAddressEqual,
  type Log,
  type PublicClient,
} from 'viem'
import type { BlockEmitter, EventType, LogFilter2, TokenManager } from '../'
import { MemoryProfiler } from '../MemoryProfiler.js'
import {
  hyperBeatDepositVaultAbi,
  hyperBeatRedemptionVaultAbi,
  hyperFeedDataFeedAbi,
} from './abi/index'
import { HyperBeatEventsAbi } from './HyperBeatEvents'
import type { FactoryHyperBeat, HyperBeatPoolState } from './types'

export class HyperBeatStableVaultExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  readonly blockEmitter: BlockEmitter
  paymentTokensRedeem: Address[] = []
  paymentTokensDeposit: Address[] = []

  factory: FactoryHyperBeat
  vaultState: AddressMap<HyperBeatPoolState> = new AddressMap()
  public instantFee: bigint
  public minAmount = 0n
  public instantFeeRedeem = 0n
  public minAmountRedeem = 0n
  public mTokenPrice = 0n
  latestBlock = 0n

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler(
    'HyperBeatStableVaultExtractor',
  )

  constructor(
    client: PublicClient,
    factory: FactoryHyperBeat,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
    blockEmitter: BlockEmitter,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory
    this.blockEmitter = blockEmitter
    this.instantFee = 0n

    logFilter.addFilter(HyperBeatEventsAbi, (logs) => {
      if (!logs) {
        logger.warning(
          'HyperBeatUSDT Extractor: Log collecting failed. Pools refetching',
        )
        return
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
        `HyperBeatUSDT Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
    loopInterval(
      () => this.updateVaultAssetPrices(),
      factory.priceUpdateInterval,
    )
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('HyperBeatUSDT Extractor: Log blockNumber is null', {
        log,
      })
      return 'eventIgnore'
    }
    if (!this.vaultState) {
      logger.warning(
        'HyperBeatUSDT Extractor: Vault state is not initialized',
        {
          log,
        },
      )
      return 'eventIgnore'
    }

    if (isAddressEqual(log.address, this.factory.depositVault)) {
      const { args, eventName } = decodeEventLog({
        abi: hyperBeatDepositVaultAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'AddPaymentToken': {
          this.addNewVaultData(args.token)
          return 'eventKnown'
        }
        case 'SetInstantFee': {
          this.instantFee = args.newFee
          return 'eventKnown'
        }
        case 'SetMinAmount': {
          this.minAmount = args.newAmount
          return 'eventKnown'
        }
      }
    }

    if (isAddressEqual(log.address, this.factory.redemptionVault)) {
      const { args, eventName } = decodeEventLog({
        abi: hyperBeatRedemptionVaultAbi,
        data: log.data,
        topics: log.topics,
      })
      switch (eventName) {
        case 'AddPaymentToken': {
          const vault = this.vaultState.get(args.token)
          this.paymentTokensRedeem.push(getAddress(args.token))

          if (vault) {
            vault.supportsRedeem = true
            this.vaultState.set(args.token, vault)
          }
          return 'eventKnown'
        }
        case 'SetInstantFee': {
          this.instantFeeRedeem = args.newFee
          return 'eventKnown'
        }
        case 'SetMinAmount': {
          this.minAmountRedeem = args.newAmount
          return 'eventKnown'
        }
      }
    }

    return 'eventIgnore'
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addVaultFromFactory()

    logger.info(
      `HyperBeatUSDT is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  async updateVaultAssetPrices() {
    const allVaults = this.vaultState.values().toArray()

    const {
      blockNumber,
      results: [updatedmTokenPrice, ...updatedPrices],
    } = await multicallWithBlock(this.client, {
      contracts: [
        {
          address: this.factory.mTokenDataFeed,
          abi: hyperFeedDataFeedAbi,
          functionName: 'getDataInBase18',
        },
        ...allVaults.map(
          (vault) =>
            ({
              address: vault.dataFeed,
              abi: hyperFeedDataFeedAbi,
              functionName: 'getDataInBase18',
            }) as const,
        ),
      ],
      allowFailure: false,
    })

    if (this.latestBlock >= blockNumber) {
      logger.info(`HyperBeatUSDT: outdated block ${blockNumber}`)
      return
    }

    this.mTokenPrice = updatedmTokenPrice

    for (const [vaultState, updatedPrice] of _.zip(allVaults, updatedPrices)) {
      const vaultAsset = vaultState.token0.address
      const vault = this.vaultState.get(vaultAsset)
      if (vault) {
        vault.price = updatedPrice
        vault.supportsRedeem = this.paymentTokensRedeem.includes(
          getAddress(vaultAsset),
        )
        this.vaultState.set(vaultAsset, vault)
      }
    }
    this.latestBlock = blockNumber
  }

  private async addVaultFromFactory() {
    const [
      paymentTokensDeposit,
      paymentTokensRedeem,
      mTokenPrice,
      instantFee,
      instantFeeRedeem,
      minAmount,
      minAmountRedeem,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: this.factory.depositVault,
          abi: hyperBeatDepositVaultAbi,
          functionName: 'getPaymentTokens',
        },
        {
          address: this.factory.redemptionVault,
          abi: hyperBeatRedemptionVaultAbi,
          functionName: 'getPaymentTokens',
        },
        {
          address: this.factory.mTokenDataFeed,
          abi: hyperFeedDataFeedAbi,
          functionName: 'getDataInBase18',
        },
        {
          address: this.factory.depositVault,
          abi: hyperBeatDepositVaultAbi,
          functionName: 'instantFee',
        },
        {
          address: this.factory.redemptionVault,
          abi: hyperBeatRedemptionVaultAbi,
          functionName: 'instantFee',
        },
        {
          address: this.factory.depositVault,
          abi: hyperBeatDepositVaultAbi,
          functionName: 'minAmount',
        },
        {
          address: this.factory.redemptionVault,
          abi: hyperBeatRedemptionVaultAbi,
          functionName: 'minAmount',
        },
      ],
    })

    this.mTokenPrice = mTokenPrice
    this.instantFee = instantFee
    this.minAmount = minAmount
    this.instantFeeRedeem = instantFeeRedeem
    this.minAmountRedeem = minAmountRedeem

    paymentTokensRedeem.forEach((t) => {
      this.paymentTokensRedeem.push(getAddress(t))
    })

    const promises = paymentTokensDeposit.map(async (paymentToken) => {
      this.paymentTokensDeposit.push(paymentToken)
      const token0 = this.tokenManager.getKnownToken(paymentToken)

      if (!token0)
        throw new Error(
          `HyperBeatUSDT Extractor: unknown asset token ${paymentToken}`,
        )

      const token1 = await this.tokenManager.findToken(this.factory.hbUSDT)
      if (!token1)
        throw new Error(
          `HyperBeatUSDT Extractor: unknown asset token ${this.factory.hbUSDT}`,
        )

      if (isAddressEqual(token0.address, token1.address)) return

      try {
        const newVaultState = await this.queryVaultDataOnChain(paymentToken)

        this.vaultState.set(paymentToken, {
          token0: token0.toRToken,
          token1: token1.toRToken,
          decimals: token0.decimals,
          dataFeed: newVaultState.dataFeed,
          fee: Number(newVaultState.fee),
          stable: newVaultState.stable,
          price: newVaultState.price,
          supportsRedeem: this.paymentTokensRedeem.includes(
            getAddress(paymentToken),
          ),
        })
      } catch (e) {
        logger.extractorError(
          `HyperBeatUSDT pool ${paymentToken} reading from cache failed`,
          e,
        )
        return
      }
    })

    await Promise.all(promises)
  }

  private addNewVaultData = async (token: Address) => {
    this.paymentTokensDeposit.push(getAddress(token))
    const token0 = this.tokenManager.getKnownToken(token)
    if (!token0)
      throw new Error(`HyperBeatUSDT Extractor: unknown asset token ${token}`)

    const token1 = await this.tokenManager.findToken(this.factory.hbUSDT)
    if (!token1)
      throw new Error(
        `HyperBeatUSDT Extractor: unknown asset token ${this.factory.hbUSDT}`,
      )

    if (isAddressEqual(token0.address, token1.address)) return

    try {
      const newVaultState = await this.queryVaultDataOnChain(token)
      this.vaultState.set(token, {
        token0: token0.toRToken,
        token1: token1.toRToken,
        decimals: token0.decimals,
        dataFeed: newVaultState.dataFeed,
        fee: Number(newVaultState.fee),
        stable: newVaultState.stable,
        price: newVaultState.price,
        supportsRedeem: this.paymentTokensRedeem.includes(getAddress(token)),
      })
    } catch (e) {
      logger.extractorError(
        `HyperBeatUSDT pool ${token} reading from cache failed`,
        e,
      )
    }
  }

  private async queryVaultDataOnChain(token: Address) {
    const [dataFeed, fee, allowance, stable] = await this.client.readContract({
      address: this.factory.depositVault,
      abi: hyperBeatDepositVaultAbi,
      functionName: 'tokensConfig',
      args: [token],
    })

    const price = await this.client.readContract({
      address: dataFeed,
      abi: hyperFeedDataFeedAbi,
      functionName: 'getDataInBase18',
    })

    return {
      dataFeed,
      fee,
      allowance,
      stable,
      price,
    }
  }

  getPoolsBetweenTokenSets(_tokens0: Token[], _tokens1: Token[]) {
    return {
      prefetched: [],
      fetching: [],
    }
  }

  private getPoolCode(vault: HyperBeatPoolState): HyperBeatStablePoolCode {
    return new HyperBeatStablePoolCode(
      new HyperBeatUSDTVaultRPool(
        this.factory.depositVault,
        this.factory.redemptionVault,
        vault.token0,
        vault.token1,
        this.factory.mToken,
        vault.dataFeed,
        vault.stable,
        vault.price,
        this.mTokenPrice,
        this.instantFee,
        this.instantFeeRedeem,
        this.minAmount,
        this.minAmountRedeem,
        vault.supportsRedeem,
      ),
    )
  }

  getCurrentPoolCodes(): HyperBeatStablePoolCode[] {
    const pools = Array.from(this.vaultState.values())
    return pools.map((p) => this.getPoolCode(p))
  }

  isStarted(): boolean {
    return this.vaultState !== undefined
  }

  // Memory profiling methods
  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.vaultState.size, {
      paymentTokensDepositCount: this.paymentTokensDeposit.length,
      paymentTokensRedeemCount: this.paymentTokensRedeem.length,
      depositVault: this.factory.depositVault,
      redemptionVault: this.factory.redemptionVault,
      hbUSDT: this.factory.hbUSDT,
      mToken: this.factory.mToken,
      mTokenDataFeed: this.factory.mTokenDataFeed,
      priceUpdateInterval: this.factory.priceUpdateInterval,
    })
  }

  getDetailedMemoryAnalysis() {
    const vaultsBySupport = Array.from(this.vaultState.values()).reduce<
      Record<string, number>
    >((acc, vault) => {
      const redemptionSupport = vault.supportsRedeem
        ? 'supports_redeem'
        : 'no_redeem'
      const stability = vault.stable ? 'stable' : 'non_stable'
      const status = `${redemptionSupport}_${stability}`
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.vaultState.size,
      vaultsBySupport,
      {
        paymentTokensDepositCount: this.paymentTokensDeposit.length,
        paymentTokensRedeemCount: this.paymentTokensRedeem.length,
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
