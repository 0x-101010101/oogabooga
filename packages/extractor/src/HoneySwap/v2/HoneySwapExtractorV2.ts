import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { Counter } from 'src/Counter.js'
import type { LogFilter2 } from 'src/LogFilter2.js'
import { MultiCallAggregator } from 'src/MulticallAggregator.js'
import { TokenManager } from 'src/TokenManager.js'
import { HoneySwapPoolCodeV2, type Token } from 'sushi'
import { HoneySwapRPoolV2, type RToken } from 'sushi/tines'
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
  public readonly assetCollateralMap: Map<Address, boolean> = new Map()
  public readonly assetSharesWithoutFees: Map<Address, bigint> = new Map()
  public static assetWeightMap: Map<Address, bigint> = new Map()
  public static registeredAssets: Address[] = []

  private readonly multiCallAggregator: MultiCallAggregator
  private readonly tokenManager: TokenManager
  private readonly factory: FactoryHoneySwap
  private readonly taskCounter: Counter
  private static priceWatcher: PriceUpdater<typeof honeyV2FactoryAbi>
  public unWatchBlocks?: () => void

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
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `honeySwapTokens-${this.multiCallAggregator.chainId}`,
      )

    this.logFilter = logFilter
    this.taskCounter = new Counter(() => {
      // do nothing
    })

    HoneySwapExtractorV2.priceWatcher = new PriceUpdater<
      typeof honeyV2FactoryAbi
    >(
      this.logFilter,
      this.multiCallAggregator,
      this.factory.honeyFactory,
      honeyV2FactoryAbi,
    )

    logFilter.addFilter(honeyV2EventsAbi, (logs?: Log[]) => {
      if (logs) {
        let eventKnown = 0
        let eventUnknown = 0
        let eventIgnore = 0
        let eventRemoved = 0
        logs.forEach((l) => {
          const data = decodeEventLog({
            abi: honeyV2EventsAbi,
            data: l.data,
            topics: l.topics,
          })

          if (l.blockNumber === null) {
            logger.extractorWarning('HoneySwap: Log blockNumber is null', { l })
            return 'eventUnknown'
          }

          if (
            this.factory.honeyFactory.toLowerCase() !== l.address.toLowerCase()
          ) {
            eventUnknown++
            return
          }

          if (l.removed) {
            eventRemoved++
            const asset = (data.args as any)?.asset
            const honeySwapPool = this.getHoneySwapPool(asset)

            if (honeySwapPool) {
              this.updateBasketMode(honeySwapPool)
              this.updateReserves(honeySwapPool)
              return
            }
          }

          const addReserves = (
            isMint: boolean,
            pool: HoneySwapPoolV2,
            amount: bigint,
          ) => {
            const success = this.addPoolReserves(
              pool,
              isMint,
              amount,
              Number(l.blockNumber),
            )
            success ? eventKnown++ : eventIgnore++
          }

          switch (data.eventName) {
            case HoneyV2FactoryEvents.HONEY_MINTED: {
              const honeySwapPool = this.getHoneySwapPool(data.args.asset)

              if (!honeySwapPool) {
                eventUnknown++
                logger.warning(`HoneySwap: Pool not found ${data.args.asset}`)
                break
              }

              addReserves(true, honeySwapPool, data.args.assetAmount)
              this.updateBasketMode(honeySwapPool)

              logger.info(`HoneySwapV2: Honey minted ${data.args.assetAmount}`)
              break
            }
            case HoneyV2FactoryEvents.HONEY_REDEEMED: {
              const honeySwapPool = this.getHoneySwapPool(data.args.asset)

              if (!honeySwapPool) {
                eventUnknown++
                logger.warning(`HoneySwap: Pool not found ${data.args.asset}`)
                break
              }

              addReserves(false, honeySwapPool, data.args.assetAmount)
              this.updateBasketMode(honeySwapPool)

              logger.info(`HoneySwapV2: Honey minted ${data.args.assetAmount}`)
              break
            }
            case HoneyV2FactoryEvents.BASKET_MODE_FORCED: {
              const honeySwapPool = this.getHoneySwapPool(
                (data.args as any)?.asset,
              )

              if (!honeySwapPool) {
                eventUnknown++
                logger.warning(
                  `HoneySwap: Pool not found ${(data.args as any)?.asset}`,
                )
                break
              }

              honeySwapPool.poolCode.pool.updateForcedBasketMode(
                data.args.forced,
              )
              logger.extractorWarning(
                `HoneySwapV2: forced basketmode setting updated`,
              )
              break
            }
            case HoneyV2FactoryEvents.COLLATERAL_ASSET_STATUS_SET: {
              const honeySwapPool = this.getHoneySwapPool(
                (data.args as any)?.asset,
              )

              if (!honeySwapPool) {
                eventUnknown++
                logger.warning(
                  `HoneySwap: Pool not found ${(data.args as any)?.asset}`,
                )
                break
              }

              this.assetCollateralMap.set(
                data.args.asset,
                data.args.isBadCollateral,
              )
              logger.extractorWarning(
                `HoneySwapV2: forced basketmode setting updated`,
              )
              break
            }
            case HoneyV2FactoryEvents.MINT_RATE_SET:
              eventKnown++
              logger.extractorWarning(
                `HoneySwapV2: MintRateSet updated${data.args.asset} ${data.args.rate}`,
              )
              break
            case HoneyV2FactoryEvents.REDEEM_RATE_SET:
              eventKnown++
              logger.extractorWarning(
                `HoneySwapV2: MintRateSet updated${data.args.asset} ${data.args.rate}`,
              )
              break
            case HoneyV2FactoryEvents.VAULT_CREATED:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: new vault created`)
              break
            default:
              logger.warning('HoneySwapV2: Unexpected event type')
          }
        })

        const recentBlock = Number(logs[logs.length - 1].blockNumber)
        const blockNumber = logs.length > 0 ? recentBlock || 0 : '<undefined>'

        const eventInfo = [
          eventKnown > 0 ? `${eventKnown} known` : '',
          eventIgnore > 0 ? `${eventIgnore} ignore` : '',
          eventUnknown > 0 ? `${eventUnknown} unknown` : '',
          eventRemoved > 0 ? `${eventRemoved} removed` : '',
        ]
          .filter((e) => e !== '')
          .join(', ')

        this.consoleLog(
          `Block ${blockNumber} ${logs.length} logs (${eventInfo}), jobs: ${this.taskCounter.counter}`,
        )
      } else {
        logger.extractorWarning(
          'HoneySwap: Log collecting failed. Pools refetching',
        )
      }
    })
  }

  // Returns whether operation is successful
  private addPoolReserves(
    honeySwapPool: HoneySwapPoolV2,
    isMint: boolean,
    assetAmount: bigint,
    blockNumber: number,
  ): boolean {
    // Don't apply change if block has already been seen
    if (blockNumber < honeySwapPool.latestReserveBlock) {
      logger.extractorInfo(
        `HoneySwap: Block already seen ${blockNumber} ${honeySwapPool.latestReserveBlock}`,
      )
      return false
    }

    // Inc reserves to the pool if minting otherwise decreases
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

  async updateBasketMode(honeySwapPool: HoneySwapPoolV2) {
    this.taskCounter.inc()
    try {
      const {
        returnValues: [basketModeMint, basketModeRedeem],
      } = (await this.multiCallAggregator.callContractSameBlock(
        this.factory.honeyFactory,
        honeyV2FactoryAbi,
        [true, false].map((isMint) => [
          HoneyV2FactoryFunctions.IS_BASKET_MODE_ENABLED,
          [isMint],
        ]),
      )) as { blockNumber: number; returnValues: [boolean, boolean] }

      honeySwapPool.poolCode.pool.updateBasketModeMint(basketModeMint)
      honeySwapPool.poolCode.pool.updateBasketModeRedeem(basketModeRedeem)
    } catch (e) {
      logger.extractorWarning(
        `HoneySwap: Update basketMode for mint and redeem failed ${honeySwapPool.poolCode.pool.token0.address}`,
        e,
      )
    }
    this.taskCounter.dec()
  }

  async updateReserves(honeySwapPool: HoneySwapPoolV2) {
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

  private normalizeReserves(reserves: bigint, decimals: number): bigint {
    if (decimals === 18) {
      return reserves
    } else if (decimals < 18) {
      return reserves / 10n ** (18n - BigInt(decimals))
    }

    throw new Error(`HoneySwap: Asset decimals > 18 ${decimals}`)
  }

  async start() {
    const startTime = performance.now()
    if (this.tokenManager.tokens.size === 0)
      await this.tokenManager.addCachedTokens()

    await this.addPoolsFromFactory()

    this.consoleLog(
      `HSExt is started and ready(${Math.round(
        performance.now() - startTime,
      )}ms) ${this.poolMap.size} pools`,
    )
    this.started = true
  }

  private getHoneySwapPool(asset: Address): HoneySwapPoolV2 | undefined {
    return this.poolMap.get(asset.toLowerCase())
  }

  getPoolForTokenPair(
    token0: Token,
    token1: Token,
  ): HoneySwapPoolCodeV2 | undefined {
    if (token0.address.toLowerCase() === this.factory.honey.toLowerCase()) {
      return this.getHoneySwapPool(token1.address)?.poolCode
    }
    if (token1.address.toLowerCase() === this.factory.honey.toLowerCase()) {
      return this.getHoneySwapPool(token0.address)?.poolCode
    }
  }

  private async addPoolsFromFactory() {
    // Get all assets and vaults from factory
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
      HoneySwapExtractorV2.registeredAssets = assets

      const { returnValues: vaultAddresses } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          honeyV2FactoryAbi,
          assets.map((asset) => [HoneyV2FactoryFunctions.VAULTS, [asset]]),
        )
      const vaults = vaultAddresses as Address[]

      // This is the number to use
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
          '0xCc97228ce8bA50FDE0B8Ed3607d0bE8963bB4e5D',
          honeyPriceFeedAbi,
          assets.map((asset) => [HoneyV2PriceFunctions.FEEDS, [asset]]),
        )

      HoneySwapExtractorV2.priceWatcher.init(feedIds as Hex[])

      // // biome-ignore lint/suspicious/noConsole: <explanation>
      // console.log(assets)
      // const { returnValues: assetCollateral } =
      //   await this.multiCallAggregator.callContractSameBlock(
      //     this.factory.honeyFactory,
      //     honeyV2FactoryAbi,
      //     assets.map((asset) => [
      //       HoneyV2FactoryFunctions.IS_BAD_COLLATERAL_ASSET,
      //       [asset],
      //     ]),
      //   )

      const assetCollateral = [false, false]
      assetCollateral.forEach((isBadCollateral, i) => {
        this.assetCollateralMap.set(assets[i], isBadCollateral as boolean)
      })

      // assetReserves.forEach((assetReserve, i) => {
      //   const reserveWithoutFee = assetReserve - this
      //   this.assetCollateralMap.set(assets[i], isBadCollateral as boolean)
      // })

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

          const poolCode = new HoneySwapPoolCodeV2(pool, this.factory.provider)
          return {
            collateralVault: vault,
            poolCode,
            latestReserveBlock,
          }
        })
        .filter((x) => !!x)

      // Update poolMap with new pool
      for (const honeySwapPool of honeySwapPools) {
        this.poolMap.set(
          honeySwapPool.poolCode.pool.token0.address.toLowerCase(),
          honeySwapPool,
        )
      }

      logger.info(`Honeyswap pools added ${honeySwapPools.length}`)
    } catch (e) {
      logger.extractorError(
        `Honeyswap add pools from factory ${this.factory.honeyFactory}`,
        e,
      )
      return
    }
  }

  private updateAssetWeights = async () => {
    try {
      const weights = (await this.multiCallAggregator.client.readContract({
        address: this.factory.honeyFactory,
        abi: honeyV2FactoryAbi,
        functionName: HoneyV2FactoryFunctions.GET_WEIGHTS,
      })) as bigint[]

      weights.forEach((weight: bigint, i: number) => {
        const assets = HoneySwapExtractorV2.registeredAssets
        HoneySwapExtractorV2.assetWeightMap.set(assets[i], weight)
        logger.info(`Updated Weights: ${assets[i]}: ${weight}`)
      })
    } catch (_) {
      logger.extractorWarning('Updated Weights Failed')
    }
  }

  public static getFactoryAssets = (): Address[] => {
    return this.priceWatcher.registeredAssets
  }

  public static getFactoryWeights = (): Map<Address, bigint> => {
    return this.priceWatcher.assetWeightMap
  }

  public static getFactoryAssetPrices = (): Map<Address, number> => {
    return this.priceWatcher.assetPriceMap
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

  getTokensPoolsQuantity(tokenMap: Map<Token, number>) {
    const add = (token: RToken) => {
      const num = tokenMap.get(token as Token) || 0
      tokenMap.set(token as Token, num + 1)
    }
    Array.from(this.poolMap.values()).forEach((asset) => {
      add(asset.poolCode.pool.token0)
      add(asset.poolCode.pool.token1)
    })
  }

  private consoleLog(log: string) {
    logger.extractorInfo(
      `HoneySwap-${this.multiCallAggregator.chainId}: ${log}`,
    )
  }

  isStarted() {
    return this.started
  }
}
