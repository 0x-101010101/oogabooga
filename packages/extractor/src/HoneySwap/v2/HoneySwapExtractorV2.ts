import { AddressMap } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import type { z } from '@oogabooga/core/zod'
import { HoneySwapPoolCodeV2 } from '@oogabooga/graph'
import { PYTH_ORACLE_ADDRESS, type PythChainId } from '@oogabooga/graph/config'
import { HoneySwapRPoolV2 } from '@oogabooga/graph/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  decodeEventLog,
  erc20Abi,
  formatUnits,
  getAddress,
  type Hex,
  isAddressEqual,
  type Log,
  type PublicClient,
  parseUnits,
  zeroAddress,
} from 'viem'
import type { EventType } from '../../Bex/types.js'
import { Counter } from '../../Counter.js'
import type { LogFilter2 } from '../../LogFilter2.js'
import { MemoryProfiler } from '../../MemoryProfiler.js'
import { MultiCallAggregator } from '../../MulticallAggregator.js'
import type { PythPriceWatcher } from '../../PythPriceWatcher/PythPriceWatcher.js'
import type { PriceResSchema } from '../../PythPriceWatcher/pyth.schema.js'
import type { PriceWatcherAssetUpdate } from '../../PythPriceWatcher/types.js'
import { TokenManager } from '../../TokenManager.js'
import type {
  FactoryHoneySwapV2,
  HoneySwapV2PoolState,
  HoneySwapV2State,
} from '../types.js'
import { HoneyV2CollateralVaultAbi } from './abi/HoneySwapV2CollateralVault.abi.js'
import { HoneySwapV2FactoryAbi } from './abi/HoneySwapV2FactoryAbi.js'
import {
  HoneyV2PriceFunctions,
  honeyPriceFeedAbi,
} from './HoneySwapPriceFeed.abi.js'
import {
  HoneyV2FactoryEvents,
  HoneyV2FactoryFunctions,
  honeyV2EventsAbi,
} from './HoneySwapV2.abi.js'
import {
  getSlotForHoneySwapFeesMap,
  getSlotForHoneySwapLowerPegOffset,
  getSlotForHoneySwapUpperPegOffset,
} from './slot-utils.js'

export class HoneySwapExtractorV2 {
  public readonly logFilter: LogFilter2
  private readonly multiCallAggregator: MultiCallAggregator
  private readonly tokenManager: TokenManager
  private readonly factory: FactoryHoneySwapV2
  private readonly taskCounter: Counter
  public client: PublicClient
  private priceWatcher: PythPriceWatcher

  public readonly poolMap: AddressMap<HoneySwapV2State> = new AddressMap()
  public readonly assetRelativeCaps: Record<
    string,
    {
      relativeCap: bigint
      refCollateral: Address
      balance: bigint
      refBalance: bigint
    }
  > = {}
  public readonly assetToIdMap: AddressMap<Hex> = new AddressMap()
  public readonly assetLowerPegOffsets: AddressMap<number> = new AddressMap()
  public readonly assetUpperPegOffsets: AddressMap<number> = new AddressMap()

  public readonly collateral: AddressMap<boolean> = new AddressMap()
  public readonly prices: AddressMap<number> = new AddressMap()
  public readonly feedIds: AddressMap<Hex> = new AddressMap()
  public readonly collectedFeesMap: AddressMap<bigint> = new AddressMap()
  public readonly assetWeightsMap: AddressMap<bigint> = new AddressMap()
  public readonly relativeCapsMap: AddressMap<bigint> = new AddressMap()

  public forcedBasketMode = false
  public isBasketModeMint = false
  public isBasketModeRedeem = false
  public cappedGlobalMint = true
  public cappedGlobalRedeem = true
  public cappedRelative = false

  public registeredAssets: Address[] = []
  public collectedAssetFees: bigint[] = []
  public assetWeights: readonly bigint[] = []
  public referenceCollateral: string = zeroAddress
  public globalCap = 0n
  private started = false
  readonly acceptableStaleness = 3_000 // 3 s

  // Memory profiling
  private readonly memoryProfiler = new MemoryProfiler('HoneySwapExtractorV2')

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factory: FactoryHoneySwapV2,
    cacheDir: string,
    logFilter: LogFilter2,
    priceWatcher: PythPriceWatcher,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.factory = factory
    this.client = client
    this.logFilter = logFilter
    this.taskCounter = new Counter(() => {})
    this.priceWatcher = priceWatcher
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
        `OpenState Extractor: Block ${blockNumber} ${logs.length} logs (${eventInfo})`,
      )
    })
  }

  private processLog(log: Log): EventType {
    if (log.blockNumber === null || log.blockHash === null) {
      logger.warning('HoneySwapV2: Log blockNumber is null', { log })
      return 'eventIgnore'
    }
    if (this.poolMap.size === 0) {
      logger.warning('HoneySwap: Pool state is not initialized', {
        log,
      })
      return 'eventIgnore'
    }

    const getHoneySwapPoolAndReturn = (asset: Address) => {
      const honeySwapPool = this.getHoneySwapPool(asset)
      if (!honeySwapPool) {
        logger.warning(`HoneySwap: Pool not found ${asset}`)
        return null
      }
      return honeySwapPool
    }

    if (log.removed) {
      const honeySwapPool = this.getHoneySwapPool(log.address)
      if (honeySwapPool) {
        this.updateReserves(honeySwapPool)
      }
      return 'eventRemoved'
    }

    const { args, eventName } = decodeEventLog({
      abi: honeyV2EventsAbi,
      data: log.data,
      topics: log.topics,
    })

    // only consider events if they come from honey factory
    if (
      !isAddressEqual(
        getAddress(log.address),
        getAddress(this.factory.honeyFactory),
      )
    ) {
      return 'eventIgnore'
    }

    this.updateBasetModeFromLogs()

    switch (eventName) {
      case HoneyV2FactoryEvents.HONEY_MINTED: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return 'eventIgnore'

        this.fetchInvariantState(args.asset)

        this.addPoolReserves(
          honeySwapPool,
          true,
          args.assetAmount,
          Number(log.blockNumber),
        )

        this.updateAssetWeightsAndCaps()

        logger.debug(`HoneySwapV2: Honey minted ${args.assetAmount}`)
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.HONEY_REDEEMED: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return 'eventIgnore'

        this.fetchInvariantState(args.asset)

        this.addPoolReserves(
          honeySwapPool,
          false,
          args.redeemAmount,
          Number(log.blockNumber),
        )
        this.updateAssetWeightsAndCaps()
        logger.info(`HoneySwapV2: Honey redeemed ${args.assetAmount}`)
        return 'eventKnown'
      }
      case HoneyV2FactoryEvents.LIQUIDATED: {
        this.fetchInvariantState(args.goodAsset)
        this.fetchInvariantState(args.badAsset)
        this.updateAssetWeightsAndCaps()
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.RECAPITALIZED: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return 'eventIgnore'
        this.fetchInvariantState(args.asset)

        this.addPoolReserves(
          honeySwapPool,
          true,
          args.amount,
          Number(log.blockNumber),
        )
        this.updateAssetWeightsAndCaps()
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.BASKET_MODE_FORCED: {
        this.updateForcedBasketMode(args.forced)
        logger.extractorWarning(`HoneySwapV2: forced basketmode updated`)
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.COLLATERAL_ASSET_STATUS_SET: {
        const { asset, isBadCollateral } = args
        this.updateFactoryCollateral(asset, isBadCollateral)
        logger.extractorWarning(`HoneySwapV2: collateral status updated`)
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.VAULT_CREATED: {
        const asset = getAddress(args.asset)
        this.addRegisteredAsset(asset, asset)
        logger.extractorWarning(`HoneySwapV2: new vault created`)
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.MINT_RATE_SET: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return 'eventIgnore'

        const address = getAddress(honeySwapPool.poolCode.token0.address)
        honeySwapPool.poolCode.mintFee = Number(args.rate)
        honeySwapPool.latestReserveBlock = Number(log.blockNumber)
        this.poolMap.set(address, honeySwapPool)

        logger.info(`HoneySwapV2: MintRate set ${args.asset}  ${args.rate}`)
        return 'eventKnown'
      }

      case HoneyV2FactoryEvents.REDEEM_RATE_SET: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return 'eventIgnore'

        const address = getAddress(honeySwapPool.poolCode.token0.address)
        honeySwapPool.poolCode.redeemFee = Number(args.rate)
        honeySwapPool.latestReserveBlock = Number(log.blockNumber)
        this.poolMap.set(address, honeySwapPool)

        logger.info(`HoneySwapV2: RedeemRate set ${args.asset}  ${args.rate}`)
        return 'eventKnown'
      }
      case HoneyV2FactoryEvents.DEPEG_OFFSETS_SET: {
        const asset = args.asset.toLowerCase() as Address
        this.assetLowerPegOffsets.set(asset, Number(args.lower))
        this.assetUpperPegOffsets.set(asset, Number(args.upper))
        logger.info(
          `HoneySwapV2: pegs offsets set ${args.asset}  ${args.lower} ${args.upper}`,
        )
        return 'eventKnown'
      }
      case HoneyV2FactoryEvents.REFERENCE_COLLATERAL_SET: {
        this.referenceCollateral = getAddress(args.asset)
        logger.info(`HoneySwapV2: collateral updated: ${args.asset}`)
        return 'eventKnown'
      }
      case HoneyV2FactoryEvents.GLOBAL_CAP_SET: {
        this.globalCap = args.globalCap
        logger.info(`HoneySwapV2: global cap updated: ${args.globalCap}`)
        return 'eventKnown'
      }
    }
    return 'eventIgnore'
  }

  private updateBasetModeFromLogs = async () => {
    const [isMintBasketMode, isRedeemBasetMode] =
      await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: [
          {
            address: this.factory.honeyFactory,
            abi: HoneySwapV2FactoryAbi,
            functionName: 'isBasketModeEnabled',
            args: [true],
          },
          {
            address: this.factory.honeyFactory,
            abi: HoneySwapV2FactoryAbi,
            functionName: 'isBasketModeEnabled',
            args: [false],
          },
        ],
      })

    this.updateRedeemBasketMode(isRedeemBasetMode)
    this.updateMintBasketMode(isMintBasketMode)
  }

  private handlePriceUpdate = (priceRes: z.infer<typeof PriceResSchema>) => {
    const updatedAssets: PriceWatcherAssetUpdate[] = []

    for (const { id, price } of priceRes.parsed) {
      const asset = this.priceWatcher.poolToFeedIdMap.get(`0x${id}`)
      if (!asset) continue
      const newPrice = Number(price.price)
      updatedAssets.push({ asset, feedId: id, price: newPrice })
    }

    // this.updateRedeemBasketMode(this.isBasketModeEnabled(false, updatedAssets))
    // this.updateMintBasketMode(this.isBasketModeEnabled(true, updatedAssets))
  }

  public start = async () => {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0) {
      await this.tokenManager.addCachedTokens()
    }
    await this.addPoolsFromFactory()
    this.priceWatcher.addCallback(this.handlePriceUpdate)

    logger.info(
      `HSExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.poolMap.size} pools`,
    )
    this.started = true
  }

  public addPoolsFromFactory = async () => {
    try {
      const honey = this.tokenManager.getKnownToken(this.factory.honey)
      if (!honey) {
        throw new Error(`Honey token not found ${this.factory.honey}`)
      }

      const { returnValue: numAssets } =
        await this.multiCallAggregator.call<bigint>(
          this.factory.honeyFactory,
          HoneySwapV2FactoryAbi,
          HoneyV2FactoryFunctions.NUM_REGISTERED_ASSETS,
        )

      const registeredAssets = await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: [...Array(Number(numAssets)).keys()].map((idx) => ({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.REGISTERED_ASSETS,
          args: [idx],
        })),
      })

      this.registeredAssets = registeredAssets.map((a) => getAddress(a))
      const vaultAddresses = await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: registeredAssets.map((asset) => ({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.VAULTS,
          args: [asset],
        })),
      })

      const { returnValues: assetReserves, blockNumber: latestReserveBlock } =
        await this.multiCallAggregator.callSameBlock(
          vaultAddresses.map((vault) => ({
            abi: erc20Abi,
            address: vault,
            functionName: 'balanceOf',
            args: [this.factory.honeyFactory],
          })),
        )

      const mintRates = await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: registeredAssets.map((asset) => ({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.MINT_RATES,
          args: [asset],
        })),
      })

      const redeemRates = await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: registeredAssets.map((asset) => ({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.REDEEM_RATES,
          args: [asset],
        })),
      })

      this.forcedBasketMode =
        await this.multiCallAggregator.client.readContract({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.FORCED_BASKET_MODE,
          args: [],
        })

      const assetCollateral = await this.multiCallAggregator.client.multicall({
        allowFailure: false,
        contracts: registeredAssets.map((asset) => ({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.IS_BAD_COLLATERAL_ASSET,
          args: [asset],
        })),
      })

      const { returnValues: feedIds } =
        await this.multiCallAggregator.callContractSameBlock(
          PYTH_ORACLE_ADDRESS[this.multiCallAggregator.chainId as PythChainId],
          honeyPriceFeedAbi,
          registeredAssets.map((asset) => [
            HoneyV2PriceFunctions.FEEDS,
            [asset],
          ]),
        )

      const referenceCollateral =
        await this.multiCallAggregator.client.readContract({
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.REFERENCE_COLLATERAL,
          args: [],
        })

      this.referenceCollateral = getAddress(referenceCollateral)
      this.globalCap = await this.multiCallAggregator.client.readContract({
        address: this.factory.honeyFactory,
        abi: HoneySwapV2FactoryAbi,
        functionName: HoneyV2FactoryFunctions.GLOBAL_CAP,
        args: [],
      })

      const lowerPegs = await Promise.all(
        this.registeredAssets.map((asset) => {
          return this.multiCallAggregator.client.getStorageAt({
            address: this.factory.honeyFactory,
            slot: getSlotForHoneySwapLowerPegOffset(asset),
          })
        }),
      )

      const upperPegs = await Promise.all(
        this.registeredAssets.map((asset) => {
          return this.multiCallAggregator.client.getStorageAt({
            address: this.factory.honeyFactory,
            slot: getSlotForHoneySwapUpperPegOffset(asset),
          })
        }),
      )

      const custodyInfos = await this.client.multicall({
        allowFailure: false,
        contracts: vaultAddresses.map(
          (v) =>
            ({
              address: v,
              abi: HoneyV2CollateralVaultAbi,
              functionName: 'custodyInfo',
            }) as const,
        ),
      })

      const honeySwapPools = Array.from(
        { length: Number(numAssets) },
        (_, i) => {
          const assetAddress = registeredAssets[i]
          const vault = vaultAddresses[i]
          const assetReserve = assetReserves[i] as bigint
          const mintRate = mintRates[i]
          const redeemRate = redeemRates[i]
          const collateral = assetCollateral[i]
          const lowerPeg = lowerPegs[i]
          const upperPeg = upperPegs[i]
          const feedId = feedIds[i] as Hex
          const [isCustodyVault, custodyAddress] = custodyInfos[i]

          const asset = this.tokenManager.getKnownToken(assetAddress)
          if (!asset) {
            logger.extractorWarning(
              `Honeyswap: Asset not found on tokenlist ${assetAddress}`,
            )
            return undefined
          }

          const normalizedReserves = this.normalizeReserves(
            assetReserve,
            asset.decimals,
          )

          this.assetLowerPegOffsets.set(assetAddress, Number(lowerPeg))
          this.assetUpperPegOffsets.set(assetAddress, Number(upperPeg))
          this.updateFactoryCollateral(assetAddress, collateral)
          this.addRegisteredAsset(assetAddress, feedId)

          const mintFee = this.parseConversionRates(mintRate)
          const redeemFee = this.parseConversionRates(redeemRate)
          this.updatePoolRelativeCaps()

          const poolState: HoneySwapV2PoolState = {
            address: this.factory.honeyFactory,
            token0: asset.toRToken,
            token1: honey.toRToken,
            mintFee: mintFee,
            redeemFee: redeemFee,
            reserve0: normalizedReserves ?? -1n,
            reserve1: normalizedReserves ?? -1n,
            isBasketModeMint: this.isBasketModeMint,
            isBasketModeRedeem: this.isBasketModeRedeem,
            cappedGlobalMint: this.cappedGlobalMint,
            cappedGlobalRedeem: this.cappedGlobalRedeem,
            cappedRelative: this.cappedRelative,
            totalShares: 0n,
            totalAssets: 0n,
            vaultShares: 0n,
            vaultTotalAssets: 0n,
            polFeeCollectorFeeRate: 0n,
            collectedAssetFeesShares: 0n,
            assetRelativeCaps: this.assetRelativeCaps,
          }

          this.poolMap.set(getAddress(poolState.token0.address), {
            collateralVault: {
              vault: vault as Address,
              isCustodyVault,
              custodyAddress,
            },
            poolCode: poolState,
            latestReserveBlock,
            feedId,
          })
          return {
            collateralVault: vault,
            poolCode: poolState,
            latestReserveBlock,
            feedId,
          }
        },
      ).filter((x) => !!x)

      honeySwapPools.forEach((pool) => {
        const asset = getAddress(pool.poolCode.token0.address)
        this.priceWatcher.addFeedAssetPair(asset, pool.feedId)
        this.fetchInvariantState(asset)
      })

      await this.updateAssetWeightsAndCaps()
      await this.updateBasetModeFromLogs()

      logger.info(`Honeyswap pools added ${honeySwapPools.length}`)
    } catch (e) {
      logger.extractorError(
        `Honeyswap add pools from factory ${this.factory.honeyFactory}`,
        e,
      )
      return
    }
  }

  private updateReserves = async (honeySwapPool: HoneySwapV2State) => {
    this.taskCounter.inc()
    const asset = honeySwapPool.poolCode.token0
    try {
      const { returnValue: assetReserves, blockNumber } =
        await this.multiCallAggregator.call<bigint>(
          honeySwapPool.collateralVault.vault,
          erc20Abi,
          'balanceOf',
          [this.factory.honeyFactory],
        )

      await this.fetchInvariantState(asset.address)
      await this.updateAssetWeightsAndCaps()

      const normalizedReserves = this.normalizeReserves(
        assetReserves,
        asset.decimals,
      )

      if (!normalizedReserves) return

      honeySwapPool.poolCode.reserve0 = normalizedReserves
      honeySwapPool.poolCode.reserve1 = normalizedReserves
      honeySwapPool.latestReserveBlock = blockNumber
      this.poolMap.set(asset.address, honeySwapPool)
    } catch (e) {
      logger.extractorWarning(
        `HoneySwap: Update reserves failed ${asset.address}`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  private addPoolReserves(
    honeySwapPool: HoneySwapV2State,
    isMint: boolean,
    inputAmount: bigint,
    blockNumber: number,
  ): boolean {
    if (blockNumber < honeySwapPool.latestReserveBlock) {
      logger.extractorInfo(
        `HoneySwap: Block already seen ${blockNumber} ${honeySwapPool.latestReserveBlock}`,
      )
      return false
    }

    let amount = inputAmount
    const poolCode = this.getPoolCode(honeySwapPool)
    if (!isMint) {
      amount = -poolCode.pool.calcOutByInWithoutFee(amount, false)
    }

    const newreserve = honeySwapPool.poolCode.reserve0 + amount
    const invalidreserves = newreserve < 0n
    if (!invalidreserves) {
      logger.extractorWarning(
        `HoneySwap: update reserves failed ${inputAmount} ${blockNumber} ${isMint}`,
      )
      this.updateReserves(honeySwapPool)
      return true
    }

    const address = getAddress(honeySwapPool.poolCode.token0.address)
    honeySwapPool.poolCode.reserve0 = newreserve
    honeySwapPool.poolCode.reserve1 = newreserve
    honeySwapPool.latestReserveBlock = blockNumber
    this.poolMap.set(address, honeySwapPool)
    return true
  }

  public isBasketModeEnabled(
    isMint: boolean,
    updatedAssets: PriceWatcherAssetUpdate[],
  ) {
    if (this.forcedBasketMode) {
      this.updateForcedBasketMode(true)
      return true
    }
    const assets = this.registeredAssets

    for (let i = 0; i < assets.length; i++) {
      const isPegged = this.isPegged(assets[i]!, updatedAssets)

      if (isMint) {
        const badCollateral = this.collateral.get(assets[i]!)
        if (isPegged && !badCollateral) {
          return false
        }
      } else if (!isPegged) {
        const usedAsCollateral = this.getSharesWithoutFees(assets[i]) > 0n
        if (!usedAsCollateral) continue
        return true
      }
    }
    return !!isMint
  }

  public isPegged(asset: Address, updatedAssets: PriceWatcherAssetUpdate[]) {
    const priceEntry = updatedAssets.find((update) => update.asset === asset)
    if (!priceEntry) return false

    const priceUnformatted = priceEntry.price
    const lowerPeg = this.assetLowerPegOffsets.get(asset)
    const upperPeg = this.assetUpperPegOffsets.get(asset)

    if (priceEntry.feedId && priceUnformatted && lowerPeg && upperPeg) {
      const price = parseUnits(formatUnits(BigInt(priceUnformatted), 8), 18)
      return 1e18 - lowerPeg <= price && price <= 1e18 + upperPeg
    }
    return false
  }

  private updateForcedBasketMode(forcedBasketMode: boolean): void {
    this.forcedBasketMode = forcedBasketMode
    this.updateMintBasketMode(true)
    this.updateRedeemBasketMode(true)
  }

  private updateMintBasketMode(isBasketMode: boolean): void {
    this.poolMap
      .values()
      .toArray()
      .forEach((p) => {
        p.poolCode.isBasketModeMint = isBasketMode
      })
  }

  private updateRedeemBasketMode(isBasketMode: boolean): void {
    this.poolMap
      .values()
      .toArray()
      .forEach((p) => {
        p.poolCode.isBasketModeRedeem = isBasketMode
      })
  }

  private addRegisteredAsset = (asset: Address, feedId: Hex) => {
    if (!this.prices.has(asset)) {
      this.feedIds.set(asset, feedId)
      this.prices.set(asset, 0)
      if (!this.registeredAssets.includes(asset)) {
        this.registeredAssets.push(asset)
      }
    }
  }

  public isCappedGlobal(isMint: boolean, collateralAsset: Address): boolean {
    const weights = this.assetWeights

    for (let i = 0; i < this.registeredAssets.length; i++) {
      if (
        isMint &&
        !isAddressEqual(this.registeredAssets[i], collateralAsset)
      ) {
        continue
      }
      if (
        !isMint &&
        isAddressEqual(this.registeredAssets[i], collateralAsset)
      ) {
        continue
      }
      if (weights[i] > this.globalCap) {
        return false
      }
    }
    return true
  }

  private updatePoolRelativeCaps() {
    for (const _registeredAsset of this.registeredAssets) {
      const refCollateral = getAddress(this.referenceCollateral)
      const registeredAsset = getAddress(_registeredAsset)

      const balance = this.getSharesWithoutFees(registeredAsset)
      const refBalance = this.getSharesWithoutFees(refCollateral)
      const relativeCap = this.relativeCapsMap.get(registeredAsset) || BigInt(0)

      if (balance < 0n || refBalance < 0n) {
        logger.info('HSV2_NEG_BALANCES', {
          block: this.logFilter.lastProcessedBlock,
          asset: registeredAsset,
          refCollateral,
          balance: balance.toString(),
          refBalance: refBalance.toString(),
          negative: {
            balance: balance < 0n,
            refBalance: refBalance < 0n,
          },
        })
      }
      this.assetRelativeCaps[registeredAsset] = {
        refCollateral,
        balance,
        refBalance,
        relativeCap,
      }
    }
  }

  private getSharesWithoutFees(asset: Address): bigint {
    const pool = this.getHoneySwapPool(asset)
    if (!pool) return 0n
    const collectedPoolFees = this.getCollectedfees(
      pool.poolCode.token0.address,
    )
    return pool.poolCode.vaultShares - collectedPoolFees
  }

  private async fetchInvariantState(asset: Address) {
    const pool = this.poolMap.get(getAddress(asset))
    if (!pool) return

    const vault = pool.collateralVault.vault
    const isCustodyVault = pool.collateralVault.isCustodyVault
    const custodyAddress = pool.collateralVault.custodyAddress

    const [
      totalSupply,
      totalAssets,
      totalAssetsAtVault,
      totalAssetsAtCustody,
      vaultShares,
      polFeeCollectorFeeRate,
    ] = await this.client.multicall({
      allowFailure: false,
      contracts: [
        {
          address: vault,
          abi: HoneyV2CollateralVaultAbi,
          functionName: 'totalSupply',
        },
        {
          address: vault,
          abi: HoneyV2CollateralVaultAbi,
          functionName: 'totalAssets',
        },
        {
          address: asset,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [vault],
        },
        {
          address: asset,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [custodyAddress],
        },
        {
          address: vault,
          abi: erc20Abi,
          functionName: 'balanceOf',
          args: [this.factory.honeyFactory],
        },
        {
          address: this.factory.honeyFactory,
          abi: HoneySwapV2FactoryAbi,
          functionName: 'polFeeCollectorFeeRate',
        },
      ],
    })
    const totalVaultAssets = isCustodyVault
      ? totalAssetsAtCustody
      : totalAssetsAtVault

    const collectedAssetFeesSlot =
      await this.multiCallAggregator.client.getStorageAt({
        address: this.factory.honeyFactory,
        slot: getSlotForHoneySwapFeesMap(asset),
      })
    const collectedAssetFeesShares = BigInt(Number(collectedAssetFeesSlot))

    pool.poolCode.totalShares = totalSupply
    pool.poolCode.totalAssets = totalAssets
    pool.poolCode.vaultShares = vaultShares

    pool.poolCode.vaultTotalAssets = totalVaultAssets
    pool.poolCode.polFeeCollectorFeeRate = polFeeCollectorFeeRate
    pool.poolCode.collectedAssetFeesShares = collectedAssetFeesShares

    this.poolMap.set(getAddress(asset), pool)
  }

  protected convertToAssets(
    shares: bigint,
    totalSupply: bigint,
    totalAssets: bigint,
  ): bigint {
    return (shares * totalAssets) / totalSupply
  }

  private updateFactoryCollateral = (asset: Address, collateral: boolean) => {
    this.collateral.set(asset, collateral)
  }

  private getHoneySwapPool(asset: Address): HoneySwapV2State | undefined {
    return this.poolMap.get(getAddress(asset))
  }

  private getCollectedfees(vault: Address): bigint {
    const collectedFee = this.collectedFeesMap.get(vault)
    return collectedFee ?? 0n
  }

  private updateAssetWeightsAndCaps = async () => {
    const registeredAssets = this.poolMap.keys().toArray()
    const collectedAssetFees = await Promise.all(
      registeredAssets.map((asset) => {
        return this.multiCallAggregator.client.getStorageAt({
          address: this.factory.honeyFactory,
          slot: getSlotForHoneySwapFeesMap(asset),
        })
      }),
    )
    const relativeCaps = await this.multiCallAggregator.client.multicall({
      allowFailure: false,
      contracts: registeredAssets.map((asset) => ({
        address: this.factory.honeyFactory,
        abi: HoneySwapV2FactoryAbi,
        functionName: HoneyV2FactoryFunctions.RELATIVE_CAP,
        args: [asset],
      })),
    })
    this.assetWeights = await this.multiCallAggregator.client.readContract({
      address: this.factory.honeyFactory,
      abi: HoneySwapV2FactoryAbi,
      functionName: HoneyV2FactoryFunctions.GET_WEIGHTS,
      args: [],
    })

    registeredAssets.forEach((asset: Address, index: number) => {
      this.relativeCapsMap.set(asset, relativeCaps[index])
    })

    this.poolMap
      .values()
      .toArray()
      .forEach((pc, i) => {
        const fees = BigInt(collectedAssetFees[i]!)
        const asset = pc.poolCode.token0.address as Address
        this.collectedFeesMap.set(asset, fees)

        const isCappedGlobalMint = this.isCappedGlobal(true, asset)
        const isCappedGlobalRedeem = this.isCappedGlobal(false, asset)
        this.updatePoolRelativeCaps()

        pc.poolCode.cappedGlobalMint = isCappedGlobalMint
        pc.poolCode.cappedGlobalRedeem = isCappedGlobalRedeem
        pc.poolCode.cappedRelative = this.cappedRelative
        pc.poolCode.assetRelativeCaps = this.assetRelativeCaps
      })

    return { collectedAssetFees, assetWeights: this.assetWeights, relativeCaps }
  }

  private normalizeReserves(
    reserves: bigint,
    decimals: number,
  ): bigint | undefined {
    if (decimals === 18) {
      return reserves
    } else if (decimals < 18) {
      return reserves / 10n ** (18n - BigInt(decimals))
    }

    logger.extractorWarning(`HoneySwap: Asset decimals > 18 ${decimals}`)
    return undefined
  }

  private parseConversionRates(rate: bigint): number {
    invariant(rate >= 0n, 'Honeyswap Conversion rate is negative')
    return Number(10n ** 18n - rate) / 1e18
  }

  getCurrentPoolCodes(): HoneySwapPoolCodeV2[] {
    if (
      Date.now() - this.priceWatcher.lastUpdateTime * 1_000 >
      this.acceptableStaleness
    ) {
      return []
    }

    return this.poolMap
      .values()
      .toArray()
      .map((ps) => this.getPoolCode(ps))
  }

  getPoolCode(state: HoneySwapV2State): HoneySwapPoolCodeV2 {
    const pool = state.poolCode
    const pc = new HoneySwapRPoolV2({
      address: this.factory.honeyFactory,
      token0: pool.token0,
      token1: pool.token1,
      mintFee: pool.mintFee,
      redeemFee: pool.redeemFee,
      reserve0: pool.reserve0,
      isBasketModeMint: pool.isBasketModeMint ? 1 : 0,
      isBasketModeRedeem: pool.isBasketModeRedeem ? 1 : 0,
      cappedGlobalMint: pool.cappedGlobalMint ? 1 : 0,
      cappedGlobalRedeem: pool.cappedGlobalRedeem ? 1 : 0,
      cappedRelative: pool.cappedRelative ? 1 : 0,
      totalShares: pool.totalShares,
      totalAssets: pool.totalAssets,
      vaultShares: pool.vaultShares,
      vaultTotalAssets: pool.vaultTotalAssets,
      polFeeCollectorFeeRate: pool.polFeeCollectorFeeRate,
      collectedAssetFeesShares: pool.collectedAssetFeesShares,
      // Convert Record to array format expected by schema
      assetRelativeCaps: Object.entries(this.assetRelativeCaps).map(
        ([key, cap]) => ({
          key,
          relativeCap: cap.relativeCap,
          refCollateral: cap.refCollateral,
          balance: cap.balance,
          refBalance: cap.refBalance,
        }),
      ),
    })
    return new HoneySwapPoolCodeV2(pc)
  }

  isStarted() {
    return this.started
  }

  // Memory profiling methods
  getMemoryUsage() {
    return this.memoryProfiler.getMemoryUsage(this.poolMap.size, {
      registeredAssets: this.registeredAssets.length,
      pricesCount: this.prices.size,
      feedIdsCount: this.feedIds.size,
      collateralCount: this.collateral.size,
      collectedFeesCount: this.collectedFeesMap.size,
      assetWeightsCount: this.assetWeightsMap.size,
      relativeCapsCount: this.relativeCapsMap.size,
      assetLowerPegOffsetsCount: this.assetLowerPegOffsets.size,
      assetUpperPegOffsetsCount: this.assetUpperPegOffsets.size,
    })
  }

  getDetailedMemoryAnalysis() {
    const poolsByStatus = Array.from(this.poolMap.values()).reduce<
      Record<string, number>
    >((acc, pool) => {
      const isMintBasket = pool.poolCode.isBasketModeMint
      const isRedeemBasket = pool.poolCode.isBasketModeRedeem
      const status = `mint:${isMintBasket ? 'basket' : 'single'}_redeem:${isRedeemBasket ? 'basket' : 'single'}`
      acc[status] = (acc[status] || 0) + 1
      return acc
    }, {})

    return this.memoryProfiler.getDetailedMemoryAnalysis(
      this.poolMap.size,
      poolsByStatus,
      {
        registeredAssets: this.registeredAssets.length,
        assetRelativeCapsEntries: Object.keys(this.assetRelativeCaps).length,
        forcedBasketMode: this.forcedBasketMode,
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
