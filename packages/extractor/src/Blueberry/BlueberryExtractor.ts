import { AddressMap, loopInterval, multicallWithBlock } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph'
import { BlueberryPoolCode } from '@oogabooga/graph/router/pool-codes/BlueberryPool'
import { BlueberryRPool } from '@oogabooga/graph/tines'
import type { Address } from 'abitype'
import {
  decodeEventLog,
  isAddressEqual,
  type Log,
  type PublicClient,
  parseUnits,
  zeroAddress,
} from 'viem'
import type { EventType, LogFilter2, TokenManager } from '..'
import { hyperVaultRouterAbi } from './abi/HyperVaultRouter.abi'
import { BlueberryEventsAbi } from './BlueberryEvents'
import type { BlueberryPoolState, FactoryBluebery } from './types'

export class BlueberryExtractor {
  readonly client: PublicClient
  readonly tokenManager: TokenManager
  readonly logFilter: LogFilter2
  withdrawalAsset: Address = zeroAddress
  withdrawalAssetToken: Token | undefined
  withdrawalAssetIndex: number | undefined
  sharesToken: Token | undefined
  minDeposit = 0n
  maxRedeemable = 0n
  factory: FactoryBluebery
  assetState: Map<number, BlueberryPoolState> = new Map()
  assetIndexes = new AddressMap<number>()
  latestBlock = 0n

  constructor(
    client: PublicClient,
    factory: FactoryBluebery,
    logFilter: LogFilter2,
    tokenManager: TokenManager,
  ) {
    this.client = client

    this.tokenManager = tokenManager
    this.logFilter = logFilter
    this.factory = factory

    logFilter.addFilter(BlueberryEventsAbi, (logs) => {
      if (!logs) {
        logger.warning(
          'Blueberry Extractor: Log collecting failed. Pools refetching',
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
        `Blueberry Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
    loopInterval(
      () => this.updateVaultAssetPrices(),
      factory.priceUpdateInterval,
    )
  }

  async updateVaultAssetPrices() {
    const allVaults = Array.from(this.assetState.values())

    if (allVaults.length === 0) {
      return
    }

    const contracts = allVaults.map((vault) => {
      if (vault.isRedeemPool) {
        return {
          address: this.factory.router,
          abi: hyperVaultRouterAbi,
          functionName: 'previewRedeem',
          args: [parseUnits('1', vault.token0.decimals)],
        } as const
      }

      return {
        address: this.factory.router,
        abi: hyperVaultRouterAbi,
        functionName: 'previewDeposit',
        args: [vault.token0.address, parseUnits('1', vault.token0.decimals)],
      } as const
    })

    const { blockNumber, results } = await multicallWithBlock(this.client, {
      contracts,
      allowFailure: false,
    })

    if (this.latestBlock >= blockNumber) {
      logger.info(`Blueberry Extractor: outdated block ${blockNumber}`)
      return
    }

    // Process results for each vault (deposit + optional redeem)
    let resultIndex = 0
    for (const vault of allVaults) {
      const token1amount = results[resultIndex++]

      const vaultAddress = vault.token0.address
      const assetIndex = this.assetIndexes.get(vaultAddress)
      if (!assetIndex) {
        logger.warning('Blueberry Extractor: Asset index not found', {
          vaultAddress: vaultAddress,
        })
        continue
      }

      const vaultState = this.assetState.get(assetIndex)
      if (!vaultState) {
        logger.warning('Blueberry Extractor: Vault not found', {
          vaultAddress: vaultAddress,
        })
        continue
      }

      const rate = this.parseConversionRate(
        vaultState.token0.decimals,
        vaultState.token1.decimals,
        parseUnits('1', vaultState.token0.decimals),
        token1amount,
      )

      logger.info('Blueberry Extractor: Parsed conversion rate', {
        token0decimals: vaultState.token0.decimals,
        token1decimals: vaultState.token1.decimals,
        token0amount: parseUnits('1', vaultState.token0.decimals),
        token1amount: token1amount,
        rate: rate,
      })
      vaultState.rate = rate

      this.assetState.set(assetIndex, vaultState)
    }
    this.latestBlock = blockNumber
  }

  private parseConversionRate(
    token0decimals: number,
    token1decimals: number,
    token0amount: bigint,
    token1amount: bigint,
  ): number {
    // this can range from -18 to 18
    const decimalsDiff = token0decimals - token1decimals

    // we want the output to be normalized to no decimals
    return (Number(token1amount) / Number(token0amount)) * 10 ** decimalsDiff
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('Blueberry Extractor: Log blockNumber is null', {
        log,
      })
      return 'eventIgnore'
    }

    if (!isAddressEqual(log.address, this.factory.router)) {
      return 'eventIgnore'
    }

    const { args, eventName } = decodeEventLog({
      abi: hyperVaultRouterAbi,
      data: log.data,
      topics: log.topics,
    })

    switch (eventName) {
      case 'AssetAdded': {
        const { assetIndex, details } = args
        this.addNewVaultData(details.evmContract, assetIndex)

        return 'eventKnown'
      }
      case 'AssetRemoved': {
        const { assetIndex } = args
        this.assetState.delete(Number(assetIndex))
        return 'eventKnown'
      }
      default: {
        return 'eventUnknown'
      }
    }
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addVaultFromFactory()

    logger.info(
      `Blueberry Extractor is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) 1 pools`,
    )
  }

  private async addVaultFromFactory() {
    const [minDeposit, maxRedeemable, withdrawalAsset] =
      await this.client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: this.factory.router,
            abi: hyperVaultRouterAbi,
            functionName: 'minDeposit',
          } as const,
          {
            address: this.factory.router,
            abi: hyperVaultRouterAbi,
            functionName: 'maxRedeemable',
          } as const,
          {
            address: this.factory.router,
            abi: hyperVaultRouterAbi,
            functionName: 'withdrawAsset',
          } as const,
        ],
      })

    const depositAssetIndexes = await this.client.multicall({
      allowFailure: false,
      contracts: this.factory.depositAssets.map(
        (asset) =>
          ({
            address: this.factory.router,
            abi: hyperVaultRouterAbi,
            functionName: 'assetIndex',
            args: [asset],
          }) as const,
      ),
    })

    this.sharesToken = await this.tokenManager.findToken(
      this.factory.sharesToken,
    )
    if (!this.sharesToken)
      throw new Error(
        `Blueberry Extractor: unknown asset token ${this.factory.sharesToken}`,
      )

    this.factory.depositAssets.forEach((asset, index) => {
      const token0 = this.tokenManager.getKnownToken(asset)
      if (!token0)
        throw new Error(`Blueberry Extractor: unknown asset token ${asset}`)
      this.assetIndexes.set(asset, Number(depositAssetIndexes[index]))
      this.assetState.set(Number(depositAssetIndexes[index]), {
        rate: 0,
        token0: token0.toRToken,
        token1: this.sharesToken!.toRToken,
        isRedeemPool: false,
      })
    })

    this.minDeposit = minDeposit
    this.maxRedeemable = maxRedeemable
    this.withdrawalAsset = withdrawalAsset
    this.withdrawalAssetIndex = Number(
      await this.getAssetIndexOnChain(withdrawalAsset),
    )
    this.withdrawalAssetToken = this.tokenManager.getKnownToken(withdrawalAsset)
    if (!this.withdrawalAssetToken || !this.withdrawalAssetIndex)
      throw new Error(
        `Blueberry Extractor: unknown asset token ${withdrawalAsset} or index ${this.withdrawalAssetIndex}`,
      )

    // map the shares token to the withdrawal pool
    this.assetIndexes.set(this.sharesToken.address, -1)

    // asset index -1 is for the withdrawal pool, as it is guaranteed to not collide with the bigints on-chain
    this.assetState.set(-1, {
      rate: 0,
      token0: this.sharesToken.toRToken,
      token1: this.withdrawalAssetToken.toRToken,
      isRedeemPool: true,
    })

    logger.info('Blueberry Extractor: Initialized', {
      minDeposit,
      maxRedeemable,
      withdrawalAsset,
      depositAssets: this.factory.depositAssets,
      assetIndexesLength: this.assetIndexes.size,
      assetStateLength: this.assetState.size,
    })
  }

  private addNewVaultData = async (token: Address, assetIndex?: bigint) => {
    if (assetIndex && this.assetIndexes.has(token)) {
      return
    }
    const token0 = this.tokenManager.getKnownToken(token)
    if (!token0)
      throw new Error(`Blueberry Extractor: unknown asset token ${token}`)

    if (!this.sharesToken)
      throw new Error(
        `Blueberry Extractor: unknown asset token ${this.sharesToken}`,
      )

    if (!assetIndex) {
      assetIndex = await this.getAssetIndexOnChain(token)
      if (assetIndex === 0n) {
        logger.warning('Blueberry Extractor: Asset is not supported', {
          assetIndex: assetIndex,
        })
        return
      }
    }

    this.assetIndexes.set(token, Number(assetIndex))

    this.assetState.set(Number(assetIndex), {
      rate: 0,
      token0: token0.toRToken,
      token1: this.sharesToken.toRToken,
      isRedeemPool: false,
    })
  }

  private async getAssetIndexOnChain(token: Address) {
    const assetIndex = await this.client.readContract({
      address: this.factory.router,
      abi: hyperVaultRouterAbi,
      functionName: 'assetIndex',
      args: [token],
    })

    return assetIndex
  }

  getPoolsBetweenTokenSets(_tokens0: Token[], _tokens1: Token[]) {
    return {
      prefetched: [],
      fetching: [],
    }
  }

  private getPoolCode(vault: BlueberryPoolState): BlueberryPoolCode {
    return new BlueberryPoolCode(
      new BlueberryRPool(
        this.factory.router,
        vault.token0,
        vault.token1,
        // rate
        vault.rate,
        // minDeposit
        this.minDeposit,
        // maxRedeemable
        this.maxRedeemable,
      ),
    )
  }

  getCurrentPoolCodes(): BlueberryPoolCode[] {
    const pools = Array.from(this.assetState.values())
    return pools.map((p) => this.getPoolCode(p))
  }

  isStarted(): boolean {
    return this.assetState.size > 0
  }
}
