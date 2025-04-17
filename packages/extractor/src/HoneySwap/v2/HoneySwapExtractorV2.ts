import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { HoneySwapPoolCodeV2 } from '@oogabooga/graph'
import { PYTH_ORACLE_ADDRESS, type PythChainId } from '@oogabooga/graph/config'
import { HoneySwapRPoolV2, RateType } from '@oogabooga/graph/tines'
import type { EventType } from 'src/Bex/types.js'
import { Counter } from 'src/Counter.js'
import type { LogFilter2 } from 'src/LogFilter2.js'
import { MultiCallAggregator } from 'src/MulticallAggregator.js'
import { TokenManager } from 'src/TokenManager.js'
import invariant from 'tiny-invariant'
import {
  type Address,
  type Hex,
  type Log,
  type PublicClient,
  decodeEventLog,
  erc20Abi,
  formatUnits,
  getAddress,
  isAddressEqual,
  parseUnits,
  zeroAddress,
} from 'viem'
import type { FactoryHoneySwapV2, HoneySwapPoolV2 } from '../types.js'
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
import { PythPriceWatcher } from './PriceUpdater/PriceUpdater.js'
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

  public readonly poolMap: Map<string, HoneySwapPoolV2> = new Map()
  public readonly assetToIdMap: Map<string, Hex> = new Map()
  public readonly assetLowerPegOffsets: Map<string, number> = new Map()
  public readonly assetUpperPegOffsets: Map<string, number> = new Map()

  public readonly collateral: Map<Address, boolean> = new Map()
  public readonly prices: Map<Address, number> = new Map()
  public readonly feedIds: Map<Address, Hex> = new Map()
  public readonly collectedFeesMap: Map<string, bigint> = new Map()
  public readonly assetWeightsMap: Map<string, bigint> = new Map()
  public readonly relativeCapsMap: Map<string, bigint> = new Map()

  public client: PublicClient
  private readonly defaultPegOffset = 0.002e18
  private readonly lowerPegOffset = this.defaultPegOffset
  private readonly upperPegOffset = this.defaultPegOffset

  public forcedBasketMode = false
  public isBasketModeMint = false
  public isBasketModeRedeem = false
  public registeredAssets: Address[] = []
  public collectedAssetFees: bigint[] = []
  public assetWeights: readonly bigint[] = []
  public cappedGlobalMint = false
  public cappedGlobalRedeem = false
  public cappedRelative = false
  public referenceCollateral: string = zeroAddress
  public globalCap = 0n

  private priceWatcher: PythPriceWatcher
  private started = false

  /// @param client
  /// @param factories list of supported factories
  constructor(
    client: PublicClient,
    factory: FactoryHoneySwapV2,
    cacheDir: string,
    logFilter: LogFilter2,
    multiCallAggregator?: MultiCallAggregator,
    tokenManager?: TokenManager,
  ) {
    this.factory = factory
    this.client = client
    this.logFilter = logFilter
    this.taskCounter = new Counter(() => {})
    this.priceWatcher = new PythPriceWatcher(
      factory.pythBaseEndpoint,
      factory.pythRetryInterval,
    )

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
      this.registeredAssets = assets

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

      this.forcedBasketMode =
        await this.multiCallAggregator.client.readContract({
          address: this.factory.honeyFactory,
          abi: honeyV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.FORCED_BASKET_MODE,
          args: [],
        })

      const { returnValues: assetCollateral } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          assets.map((asset) => [
            HoneyV2FactoryFunctions.IS_BAD_COLLATERAL_ASSET,
            [asset],
          ]),
        )

      const { returnValues: feedIds } =
        await this.multiCallAggregator.callContractSameBlock(
          PYTH_ORACLE_ADDRESS[this.multiCallAggregator.chainId as PythChainId],
          honeyPriceFeedAbi,
          assets.map((asset) => [HoneyV2PriceFunctions.FEEDS, [asset]]),
        )

      this.referenceCollateral =
        await this.multiCallAggregator.client.readContract({
          address: this.factory.honeyFactory,
          abi: honeyV2FactoryAbi,
          functionName: HoneyV2FactoryFunctions.REFERENCE_COLLATERAL,
          args: [],
        })

      this.globalCap = await this.multiCallAggregator.client.readContract({
        address: this.factory.honeyFactory,
        abi: honeyV2FactoryAbi,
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

      this.registeredAssets.forEach((a, i) => {
        const asset = a.toLowerCase()
        this.assetLowerPegOffsets.set(asset, Number(lowerPegs[i]))
        this.assetUpperPegOffsets.set(asset, Number(upperPegs[i]))
      })

      await this.updateAssetWeightsAndCaps()

      assetCollateral.forEach((collateral, i) =>
        this.updateFactoryCollateral(assets[i], collateral as boolean),
      )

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

          const normalizedReserves = this.normalizeReserves(
            assetReserve,
            asset.decimals,
          )

          const mintFee = this.parseConversionRates(mintRate)
          const redeemFee = this.parseConversionRates(redeemRate)

          this.cappedGlobalMint = this.isCappedGlobal(true, asset.address)
          this.cappedGlobalRedeem = this.isCappedGlobal(false, asset.address)
          this.cappedRelative = this.isCappedRelative(asset.address)

          const pool = new HoneySwapRPoolV2(
            this.factory.honeyFactory,
            asset?.toRToken,
            honey,
            mintFee,
            redeemFee,
            normalizedReserves ?? -1n,
            this.isBasketModeMint,
            this.isBasketModeRedeem,
            this.cappedGlobalMint,
            this.cappedGlobalRedeem,
            this.cappedRelative,
          )

          assets.forEach((a: Address, index: number) => {
            const asset = a.toLowerCase() as Address
            this.addRegisteredAsset(asset, feedIds[index] as Hex)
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
        const asset = pool.poolCode.pool.token0.address
        const assetFormatted = asset.toLowerCase() as Address
        const feedId = feedIds[i] as Hex

        this.feedIds.set(assetFormatted, feedId)
        this.poolMap.set(assetFormatted, pool)
        this.priceWatcher.addFactoryPool(assetFormatted, pool, feedId)
      })

      this.priceWatcher.init(feedIds as Hex[], () => {
        this.isBasketModeMint = this.isBasketModeEnabled(true)
        this.isBasketModeRedeem = this.isBasketModeEnabled(false)
      })

      logger.info(`Honeyswap pools added ${honeySwapPools.length}`)
    } catch (e) {
      logger.extractorError(
        `Honeyswap add pools from factory ${this.factory.honeyFactory}`,
        e,
      )
      return
    }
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

      await this.updateAssetWeightsAndCaps()

      const normalizedReserves = this.normalizeReserves(
        assetReserves,
        honeySwapPool.poolCode.pool.token0.decimals,
      )

      if (!normalizedReserves) return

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

  private addPoolReserves(
    honeySwapPool: HoneySwapPoolV2,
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
    if (!isMint) {
      amount = -honeySwapPool.poolCode.pool.calcOutByInWithoutFee(amount, false)
    }

    const success = honeySwapPool.poolCode.pool.addAssetReserves(amount)

    if (!success) {
      logger.extractorWarning(
        `HoneySwap: update reserves failed ${inputAmount} ${blockNumber} ${isMint}`,
      )
      this.updateReserves(honeySwapPool)
    }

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
        return ['eventRemoved']
      }
      return ['eventRemoved']
    }

    switch (eventName) {
      case HoneyV2FactoryEvents.HONEY_MINTED: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return ['eventIgnore']

        this.addPoolReserves(
          honeySwapPool,
          true,
          args.assetAmount,
          Number(log.blockNumber),
        )

        this.updateAssetWeightsAndCaps()

        logger.debug(`HoneySwapV2: Honey minted ${args.assetAmount}`)
        return ['eventKnown', eventName]
      }

      case HoneyV2FactoryEvents.HONEY_REDEEMED: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return ['eventIgnore']

        this.addPoolReserves(
          honeySwapPool,
          false,
          args.redeemAmount,
          Number(log.blockNumber),
        )
        this.updateAssetWeightsAndCaps()

        logger.info(`HoneySwapV2: Honey redeemed ${args.assetAmount}`)
        return ['eventKnown', eventName]
      }

      case HoneyV2FactoryEvents.BASKET_MODE_FORCED: {
        this.updateForcedBasketMode(args.forced)
        logger.extractorWarning(
          `HoneySwapV2: forced basketmode setting updated`,
        )
        return ['eventKnown', eventName]
      }

      case HoneyV2FactoryEvents.COLLATERAL_ASSET_STATUS_SET: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return ['eventUnknown']

        const { asset, isBadCollateral } = args
        this.updateFactoryCollateral(asset, isBadCollateral)

        logger.extractorWarning(`HoneySwapV2: collateral status updated`)
        return ['eventKnown', eventName]
      }

      case HoneyV2FactoryEvents.VAULT_CREATED: {
        const asset = args.asset.toLowerCase() as Address
        this.addRegisteredAsset(asset, '0x')

        logger.extractorWarning(`HoneySwapV2: new vault created`)
        return ['eventKnown', eventName]
      }

      case HoneyV2FactoryEvents.MINT_RATE_SET: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return ['eventIgnore']

        honeySwapPool.poolCode.pool.updateRate(Number(args.rate), RateType.MINT)
        logger.info(`HoneySwapV2: MintRate set ${args.asset}  ${args.rate}`)

        return ['eventKnown', eventName]
      }

      case HoneyV2FactoryEvents.REDEEM_RATE_SET: {
        const honeySwapPool = getHoneySwapPoolAndReturn(args.asset)
        if (!honeySwapPool) return ['eventIgnore']

        honeySwapPool.poolCode.pool.updateRate(
          Number(args.rate),
          RateType.REDEEM,
        )
        logger.info(`HoneySwapV2: RedeemRate set ${args.asset}  ${args.rate}`)

        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.DEPEG_OFFSETS_SET: {
        logger.info(
          `HoneySwapV2: pegs offsets set ${args.asset}  ${args.lowerOffset} ${args.lowerOffset}`,
        )
        const asset = args.asset.toLowerCase() as Address
        this.assetLowerPegOffsets.set(asset, Number(args.lowerOffset))
        this.assetUpperPegOffsets.set(asset, Number(args.lowerOffset))

        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.REFERENCE_COLLATERAL_SET: {
        logger.info(
          `HoneySwapV2: reference collateral updated. old: ${args.old} new: ${args.asset}`,
        )

        this.referenceCollateral = args.asset
        return ['eventKnown', eventName]
      }
      case HoneyV2FactoryEvents.GLOBAL_CAP_SET: {
        logger.info(`HoneySwapV2: global cap updated: ${args.globalCap}`)
        this.globalCap = args.globalCap
        return ['eventKnown', eventName]
      }
    }

    return ['eventUnknown']
  }

  private isBasketModeEnabled(isMint: boolean) {
    if (this.forcedBasketMode) {
      this.updateForcedBasketMode(true)
      return true
    }
    const assets = this.registeredAssets

    for (let i = 0; i < assets.length; i++) {
      const isPegged = this.isPegged(assets[i]!)

      if (isMint) {
        const badCollateral = this.collateral.get(assets[i]!)

        if (isPegged && !badCollateral) {
          this.updateMintBasketMode(false)
          return false
        }
      } else if (!isPegged) {
        const usedAsCollateral = this.getSharesWithoutFees(assets[i])
        if (!usedAsCollateral) continue

        this.updateRedeemBasketMode(true)
        return true
      }
    }
    this.updateMintBasketMode(!!isMint)
    this.updateRedeemBasketMode(!!isMint)
    return !!isMint
  }

  private isPegged(_asset: Address) {
    const priceMap = this.priceWatcher.assetPriceMap
    const assetFormatted = _asset.toLowerCase() as Address
    const price = priceMap.get(this.feedIds.get(assetFormatted) as Address)

    if (
      !this.feedIds.has(assetFormatted) ||
      !this.assetUpperPegOffsets.has(assetFormatted) ||
      !this.assetLowerPegOffsets.has(assetFormatted) ||
      !price
    ) {
      return false
    }

    const priceFormatted = parseUnits(formatUnits(BigInt(price), 8), 18)
    const lowerPeg = this.assetLowerPegOffsets.get(assetFormatted)
    const upperPeg = this.assetUpperPegOffsets.get(assetFormatted)

    if (!lowerPeg || !upperPeg) return false
    return (
      1e18 - lowerPeg <= priceFormatted && priceFormatted <= 1e18 + upperPeg
    )
  }

  private updateForcedBasketMode(forcedBasketMode: boolean): void {
    this.forcedBasketMode = forcedBasketMode
    this.updateMintBasketMode(true)
    this.updateRedeemBasketMode(true)
  }

  private updateMintBasketMode(isBasketMode: boolean): void {
    this.poolMap.values().forEach((pool) => {
      pool.poolCode.pool.updateBasketModeMint(isBasketMode)
    })
  }

  private updateRedeemBasketMode(isBasketMode: boolean): void {
    this.poolMap.values().forEach((pool) => {
      pool.poolCode.pool.updateBasketModeMint(isBasketMode)
    })
  }

  private addRegisteredAsset = (asset: Address, feedId: Hex) => {
    if (!this.prices.has(asset)) {
      this.feedIds.set(asset, feedId)
      this.prices.set(asset, 0)
      this.registeredAssets.push(asset)
    }
  }

  public isCappedGlobal(isMint: boolean, collateralAsset: Address): boolean {
    const weights = this.assetWeights

    for (let i = 0; i < this.registeredAssets.length; i++) {
      if (isMint && this.registeredAssets[i] !== collateralAsset) {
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

  private _isCappedRelative(asset: Address): boolean {
    if (isAddressEqual(asset, getAddress(this.referenceCollateral))) {
      return true
    }

    const balance = this.getSharesWithoutFees(asset)
    const refBalance = this.getSharesWithoutFees(
      this.referenceCollateral as Address,
    )

    if (refBalance === BigInt(0)) return balance === BigInt(0)

    const weight = (balance * BigInt(1e18)) / refBalance
    return (
      weight <= (this.relativeCapsMap.get(asset.toLowerCase()) || BigInt(0))
    )
  }

  private isCappedRelative(asset: Address) {
    let isCappedRelative = false
    if (isAddressEqual(asset, getAddress(this.referenceCollateral))) {
      for (const registeredAsset of this.registeredAssets) {
        if (isAddressEqual(registeredAsset, asset)) {
          continue
        }
        if (!this._isCappedRelative(registeredAsset)) {
          isCappedRelative = true
        }
      }
    }
    return isCappedRelative
  }

  private getSharesWithoutFees(asset: Address): bigint {
    const pool = this.getHoneySwapPool(asset)
    if (!pool) return 0n

    const collectedPoolFees = this.getCollectedfees(pool?.poolCode.pool.address)
    return pool.poolCode.pool.getReserve0() - (collectedPoolFees ?? 0n)
  }

  private updateFactoryCollateral = (asset: Address, collateral: boolean) => {
    this.collateral.set(asset, collateral)
  }

  private getHoneySwapPool(asset: Address): HoneySwapPoolV2 | undefined {
    return this.poolMap.get(asset.toLowerCase())
  }

  private getCollectedfees(vault: Address): bigint | undefined {
    return this.collectedFeesMap.get(vault.toLowerCase())
  }

  private updateAssetWeightsAndCaps = async () => {
    const collectedAssetFees = await Promise.all(
      this.registeredAssets.map((asset) => {
        return this.multiCallAggregator.client.getStorageAt({
          address: this.factory.honeyFactory,
          slot: getSlotForHoneySwapFeesMap(asset),
        })
      }),
    )
    const { returnValues: relativeCaps } =
      await this.multiCallAggregator.callContractSameBlock(
        this.factory.honeyFactory,
        honeyV2FactoryAbi,
        this.registeredAssets.map((asset) => [
          HoneyV2FactoryFunctions.RELATIVE_CAP,
          [asset],
        ]),
      )
    this.assetWeights = await this.multiCallAggregator.client.readContract({
      address: this.factory.honeyFactory,
      abi: honeyV2FactoryAbi,
      functionName: HoneyV2FactoryFunctions.GET_WEIGHTS,
      args: [],
    })

    this.registeredAssets.forEach((a: Address, index: number) => {
      const asset = a.toLowerCase() as Address
      this.relativeCapsMap.set(asset, relativeCaps[index] as any)
    })

    const poolsArray = this.poolMap.values().toArray()
    poolsArray.forEach((poolCode, i) => {
      const pool = poolCode.poolCode.pool
      const fees = BigInt(collectedAssetFees[i] as any)
      const asset = pool.token0.address as Address

      this.collectedFeesMap.set(pool.address, fees)

      pool.updateGlobalCapMint(this.isCappedGlobal(true, asset))
      pool.updateGlobalCapRedeem(this.isCappedGlobal(false, asset))
      pool.updateRelativeCap(this.isCappedRelative(asset))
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
    return this.poolMap
      .values()
      .map((asset) => asset.poolCode)
      .toArray()
  }

  isStarted() {
    return this.started
  }
}
