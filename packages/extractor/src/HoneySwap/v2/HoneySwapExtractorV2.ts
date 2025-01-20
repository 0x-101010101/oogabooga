import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import type { EventType } from 'src/Bex/types.js'
import { Counter } from 'src/Counter.js'
import type { LogFilter2 } from 'src/LogFilter2.js'
import { MultiCallAggregator } from 'src/MulticallAggregator.js'
import { TokenManager } from 'src/TokenManager.js'
import { HoneySwapPoolCodeV2 } from 'sushi'
import { PYTH_ORACLE_ADDRESS } from 'sushi/config'
import { HoneySwapRPoolV2 } from 'sushi/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  type Hex,
  type Log,
  type PublicClient,
  decodeEventLog,
  erc20Abi,
} from 'viem'
import type { FactoryHoneySwap, HoneySwapPoolV2 } from '../types.js'
import {
  HoneyV2FactoryEvents,
  HoneyV2FactoryFunctions,
  honeyV2EventsAbi,
  honeyV2FactoryAbi,
} from './HoneySwapV2.abi.js'
import {
  HoneyV2PriceFunctions,
  honeyPriceFeedAbi,
} from './PriceUpdater/PriceUpdater.abi.js'
import { PriceUpdater } from './PriceUpdater/PriceUpdater.js'

export class HoneySwapExtractorV2 {
  public readonly logFilter: LogFilter2
  public readonly poolMap: Map<string, HoneySwapPoolV2> = new Map()
  public readonly assetSharesWithoutFees: Map<Address, bigint> = new Map()
  public readonly assetWeightMap: Map<Address, bigint> = new Map()
  public readonly assetCollateralMap: Map<Address, boolean> = new Map()

  private readonly multiCallAggregator: MultiCallAggregator
  private readonly tokenManager: TokenManager
  private readonly factory: FactoryHoneySwap
  private readonly taskCounter: Counter

  public unWatchBlocks?: () => void
  public registeredAssets: Address[] = []

  private priceWatcher: PriceUpdater
  private started = false

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factory: FactoryHoneySwap,
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.factory = factory
    this.logFilter = logFilter
    this.taskCounter = new Counter(() => {})
    this.priceWatcher = new PriceUpdater()

    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `honeySwapTokens-${this.multiCallAggregator.chainId}`,
      )

    logFilter.addFilter(honeyV2EventsAbi, (logs) => {
      if (!logs) {
        logger.warning('HoneySwapV2: Log collecting failed. Pools refetching')
        return this.addPoolsFromFactory()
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
        `HoneySwapV2: Block ${blockNumber} ${logs.length} logs (${_.listify(
          _.counting(eventNames, (x) => x),
          (eventName, count) => `${eventName}: ${count}`,
        ).join(',')}) (${eventInfo})`,
      )
    })
  }

  public start = async () => {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0) {
      await this.tokenManager.addCachedTokens()
    }

    await this.addPoolsFromFactory()
    this.unWatchBlocks = this.logFilter.addBlockFilter(async () => {
      this.updateAssetWeights()
    })

    logger.info(
      `HSExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.poolMap.size} pools`,
    )
    this.started = true
  }

  public addPoolsFromFactory = async () => {
    try {
      const honey = this.tokenManager.getKnownToken(
        this.factory.honey,
      )?.toRToken
      if (!honey) throw new Error(`Honey token not found ${this.factory.honey}`)

      const { returnValue: numAssets } =
        await this.multiCallAggregator.call<bigint>(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          HoneyV2FactoryFunctions.NUM_REGISTERED_ASSETS,
        )

      const { returnValues: registeredAssets } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          [...Array(Number(numAssets)).keys()].map((i) => [
            HoneyV2FactoryFunctions.REGISTERED_ASSETS,
            [i],
          ]),
        )

      const assets = registeredAssets as Address[]

      const { returnValues: vaultAddresses } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          assets.map((asset) => [HoneyV2FactoryFunctions.VAULTS, [asset]]),
        )

      const vaults = vaultAddresses as Address[]
      const { returnValues: assetReserves, blockNumber: latestReserveBlock } =
        await this.multiCallAggregator.callSameBlock(
          vaults.map((vault) => ({
            abi: erc20Abi,
            address: vault,
            functionName: 'balanceOf',
            args: [this.factory.honeyFactory],
          })),
        )

      const { returnValues: mintRates } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          assets.map((asset) => [HoneyV2FactoryFunctions.MINT_RATES, [asset]]),
        )

      const { returnValues: redeemRates } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          assets.map((asset) => [
            HoneyV2FactoryFunctions.REDEEM_RATES,
            [asset],
          ]),
        )

      const { returnValues: feedIds } =
        await this.multiCallAggregator.callContractSameBlock(
          PYTH_ORACLE_ADDRESS[80000],
          honeyPriceFeedAbi,
          assets.map((asset) => [HoneyV2PriceFunctions.FEEDS, [asset]]),
        )

      const forcedBasketMode =
        (await this.multiCallAggregator.client.readContract({
          address: this.factory.honeyFactory,
          abi: honeyV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.FORCED_BASKET_MODE,
          args: [],
        })) as boolean

      const honeySwapPools = _.zip(
        assets,
        vaults,
        assetReserves as bigint[],
        mintRates as bigint[],
        redeemRates as bigint[],
      )
        .map(([assetAddress, vault, assetReserve, mintRate, redeemRate]) => {
          const asset = this.tokenManager.getKnownToken(assetAddress)

          if (!asset) {
            logger.extractorWarning(
              `Honeyswap: Asset not found on tokenlist ${assetAddress}`,
            )
            return
          }

          if (mintRate !== redeemRate) {
            logger.extractorWarning(
              `Honeyswap: mintRate(${mintRate}) != redeemRate(${redeemRate}) for ${assetAddress}`,
            )
            return
          }

          const normalizedReserves = this.normalizeReserves(
            assetReserve,
            asset.decimals,
          )

          const pool = new HoneySwapRPoolV2(
            this.factory.honeyFactory,
            asset?.toRToken,
            honey,
            this.parseConversionRate(mintRate),
            normalizedReserves,
            forcedBasketMode,
          )

          assets.forEach((a: Address, index: number) => {
            const asset = a.toLowerCase() as Address
            pool.addRegisteredAsset(asset, feedIds[index] as Hex)
          })

          const poolCode = new HoneySwapPoolCodeV2(pool, this.factory.provider)
          return {
            collateralVault: vault,
            poolCode,
            latestReserveBlock,
          }
        })
        .filter((x) => !!x)

      honeySwapPools.forEach((pool, i: number) => {
        const asset = pool.poolCode.pool.token0.address.toLowerCase()
        const feedId = feedIds[i] as Hex

        this.poolMap.set(asset, pool)
        pool.poolCode.pool.addRegisteredAsset(asset as Address, feedId)
        this.priceWatcher.addFactoryPool(asset as Address, pool, feedId)
      })

      this.priceWatcher.init(feedIds as Hex[])

      logger.info(`Honeyswap pools added ${honeySwapPools.length}`)
    } catch (e) {
      logger.extractorError(
        `Honeyswap add pools from factory ${this.factory.honeyFactory}`,
        e,
      )
      return
    }
  }

  async updateBasketMode(honeySwapPool: HoneySwapPoolV2) {
    this.taskCounter.inc()
    try {
      const {
        // biome-ignore lint/correctness/noUnusedVariables: <explanation>
        returnValues: [basketModeMint, basketModeRedeem],
      } = (await this.multiCallAggregator.callContractSameBlock(
        this.factory.honeyFactory,
        honeyV2FactoryAbi,
        [true, false].map((isMint) => [
          HoneyV2FactoryFunctions.IS_BASKET_MODE_ENABLED,
          [isMint],
        ]),
      )) as { blockNumber: number; returnValues: [boolean, boolean] }

      // honeySwapPool.poolCode.pool.updateBasketModeMint(basketModeMint)
      // honeySwapPool.poolCode.pool.updateBasketModeRedeem(basketModeRedeem)
    } catch (e) {
      logger.extractorWarning(
        `HoneySwap: Update basketMode for mint and redeem failed ${honeySwapPool.poolCode.pool.token0.address}`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  private updateReserves = async (honeySwapPool: HoneySwapPoolV2) => {
    this.taskCounter.inc()
    try {
      const { returnValue: assetReserves, blockNumber } =
        await this.multiCallAggregator.call<bigint>(
          honeySwapPool.collateralVault,
          erc20Abi,
          'balanceOf',
          [this.factory.honeyFactory],
        )

      const normalizedReserves = this.normalizeReserves(
        assetReserves,
        honeySwapPool.poolCode.pool.token0.decimals,
      )

      honeySwapPool.poolCode.pool.updateAssetReserves(normalizedReserves)
      honeySwapPool.latestReserveBlock = blockNumber
    } catch (e) {
      logger.extractorWarning(
        `HoneySwap: Update reserves failed ${honeySwapPool.poolCode.pool.token0.address}`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  private updateAssetWeights = async () => {
    try {
      const weights = (await this.multiCallAggregator.client.readContract({
        address: this.factory.honeyFactory,
        abi: honeyV2FactoryAbi,
        functionName: HoneyV2FactoryFunctions.GET_WEIGHTS,
      })) as bigint[]

      this.poolMap.forEach((pool: HoneySwapPoolV2) => {
        weights.forEach((weight: bigint, i: number) => {
          const assets = this.registeredAssets
          pool.poolCode.pool.updateFactoryWeights(assets[i], weight)
          logger.info(`Updated Weights: ${assets[i]}: ${weight}`)
        })
      })
    } catch (_) {
      logger.extractorWarning('Updated Weights Failed')
    }
  }

  private addPoolReserves(
    honeySwapPool: HoneySwapPoolV2,
    isMint: boolean,
    assetAmount: bigint,
    blockNumber: number,
  ): boolean {
    if (blockNumber < honeySwapPool.latestReserveBlock) {
      logger.extractorInfo(
        `HoneySwap: Block already seen ${blockNumber} ${honeySwapPool.latestReserveBlock}`,
      )
      return false
    }

    const success = honeySwapPool.poolCode.pool.addAssetReserves(
      assetAmount * (isMint ? 1n : -1n),
    )

    if (!success) {
      logger.extractorWarning(
        `HoneySwap: update reserves failed ${assetAmount} ${blockNumber} ${isMint}`,
      )
      this.updateReserves(honeySwapPool)
      return true
    }

    honeySwapPool.latestReserveBlock = blockNumber - 1
    return true
  }

  private processLog = (
    log: Log,
  ): [Exclude<EventType, 'eventKnown'>] | ['eventKnown', string] => {
    const { args, eventName } = decodeEventLog({
      abi: honeyV2EventsAbi,
      data: log.data,
      topics: log.topics,
    })

    if (log.removed) {
      const honeySwapPool = this.getHoneySwapPool(log.address)

      if (honeySwapPool) {
        this.updateBasketMode(honeySwapPool)
        this.updateReserves(honeySwapPool)
        return ['eventRemoved']
      }
      return ['eventRemoved']
    }

    const addReserves = (
      isMint: boolean,
      pool: HoneySwapPoolV2,
      amount: bigint,
    ) => {
      this.addPoolReserves(pool, isMint, amount, Number(log.blockNumber))
    }

    switch (eventName) {
      case HoneyV2FactoryEvents.HONEY_MINTED: {
        const honeySwapPool = this.getHoneySwapPool(args.asset)

        if (!honeySwapPool) {
          logger.warning(`HoneySwap: Pool not found ${args.asset}`)
          return ['eventIgnore']
        }

        addReserves(true, honeySwapPool, args.assetAmount)
        this.updateBasketMode(honeySwapPool)

        logger.info(`HoneySwapV2: Honey minted ${args.assetAmount}`)
        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.HONEY_REDEEMED: {
        const honeySwapPool = this.getHoneySwapPool(args.asset)

        if (!honeySwapPool) {
          logger.warning(`HoneySwap: Pool not found ${args.asset}`)
          return ['eventIgnore']
        }

        addReserves(false, honeySwapPool, args.assetAmount)
        this.updateBasketMode(honeySwapPool)

        logger.info(`HoneySwapV2: Honey minted ${args.assetAmount}`)
        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.BASKET_MODE_FORCED: {
        const honeySwapPool = this.getHoneySwapPool((args as any)?.asset)

        if (!honeySwapPool) {
          logger.warning(`HoneySwap: Pool not found ${(args as any)?.asset}`)
          return ['eventUnknown']
        }

        honeySwapPool.poolCode.pool.updateForcedBasketMode(args.forced)
        logger.extractorWarning(
          `HoneySwapV2: forced basketmode setting updated`,
        )
        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.COLLATERAL_ASSET_STATUS_SET: {
        const honeySwapPool = this.getHoneySwapPool(args.asset)

        if (!honeySwapPool) {
          logger.warning(`HoneySwap: Pool not found ${args.asset}`)
          return ['eventUnknown']
        }

        const { asset, isBadCollateral } = args
        this.poolMap.forEach((pool: HoneySwapPoolV2) => {
          pool.poolCode.pool.updateFactoryCollateral(asset, isBadCollateral)
        })

        logger.extractorWarning(
          `HoneySwapV2: forced basketmode setting updated`,
        )
        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.MINT_RATE_SET:
        logger.extractorWarning(
          `HoneySwapV2: MintRateSet updated${args.asset} ${args.rate}`,
        )
        return ['eventIgnore']
      case HoneyV2FactoryEvents.REDEEM_RATE_SET: {
        logger.extractorWarning(
          `HoneySwapV2: MintRateSet updated${args.asset} ${args.rate}`,
        )
        return ['eventIgnore']
      }
      case HoneyV2FactoryEvents.VAULT_CREATED: {
        this.poolMap.forEach((pool: HoneySwapPoolV2) => {
          const asset = args.asset.toLowerCase() as Address
          pool.poolCode.pool.addRegisteredAsset(asset, '0x')
        })
        logger.extractorWarning(`HoneySwapV2: new vault created`)
        return ['eventKnown', eventName]
      }
    }
    return ['eventUnknown']
  }

  private normalizeReserves(reserves: bigint, decimals: number): bigint {
    if (decimals === 18) {
      return reserves
    } else if (decimals < 18) {
      return reserves / 10n ** (18n - BigInt(decimals))
    }

    throw new Error(`HoneySwap: Asset decimals > 18 ${decimals}`)
  }

  private getHoneySwapPool(asset: Address): HoneySwapPoolV2 | undefined {
    return this.poolMap.get(asset.toLowerCase())
  }

  private parseConversionRate(rate: bigint): number {
    invariant(rate >= 0n, 'Honeyswap Conversion rate is negative')
    return Number(10n ** 18n - rate) / 1e18
  }

  getCurrentPoolCodes(): HoneySwapPoolCodeV2[] {
    return this.poolMap
      .values()
      .map((asset) => asset.poolCode)
      .toArray()
  }

  public updateAssetCollateral = (asset: Address, collateral: boolean) => {
    if (!this.assetCollateralMap.has(asset)) {
      this.assetCollateralMap.set(asset, collateral)
    }
  }

  public updateAssetWeight = (asset: Address, weight: bigint) => {
    if (!this.assetWeightMap.has(asset)) {
      this.assetWeightMap.set(asset, weight)
    }
  }

  isStarted() {
    return this.started
  }
}
