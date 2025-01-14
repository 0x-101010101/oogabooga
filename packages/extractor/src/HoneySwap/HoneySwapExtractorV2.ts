import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import { HoneySwapPoolCodeV2, type Token } from 'sushi'
import type { LiquidityProviders } from 'sushi/router'
import { HoneySwapRPoolV2, type RToken } from 'sushi/tines'
import invariant from 'tiny-invariant'
import {
  type Address,
  type Log,
  type PublicClient,
  decodeEventLog,
  erc20Abi,
} from 'viem'
import { Counter } from '../Counter.js'
import type { LogFilter2 } from '../LogFilter2.js'
import { MultiCallAggregator } from '../MulticallAggregator.js'
import { TokenManager } from '../TokenManager.js'
import {
  HoneyEventsToAbiMap,
  HoneyFactoryEvents,
} from './HoneySwapEvent.abi.js'
import { HoneyFactoryAbi } from './HoneySwapFactoryV2.abi.js'

export type FactoryHoneySwapV2 = {
  honeyFactory: Address
  honey: Address
  provider: LiquidityProviders
}
// HoneyV2Factory: 0xAd1782b2a7020631249031618fB1Bd09CD926b31

type HoneySwapPool = {
  collateralVault: Address
  poolCode: HoneySwapPoolCodeV2
  latestReserveBlock: number
}

export class HoneySwapExtractorV2 {
  public client: PublicClient
  public readonly logFilter: LogFilter2
  public readonly poolMap: Map<string, HoneySwapPool> = new Map()

  private readonly multiCallAggregator: MultiCallAggregator
  private readonly tokenManager: TokenManager
  private readonly factory: FactoryHoneySwapV2
  private readonly taskCounter: Counter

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
    this.multiCallAggregator =
      multiCallAggregator || new MultiCallAggregator(client)

    this.tokenManager =
      tokenManager ||
      new TokenManager(
        this.multiCallAggregator,
        cacheDir,
        `honeySwapTokens-${this.multiCallAggregator.chainId}`,
      )

    this.taskCounter = new Counter(() => {
      // do nothing
    })

    this.logFilter = logFilter
    const honeyV2Events = Object.values(HoneyEventsToAbiMap)

    logFilter.addFilter(honeyV2Events, (logs?: Log[]) => {
      if (logs) {
        let eventKnown = 0
        let eventUnknown = 0
        let eventIgnore = 0
        let eventRemoved = 0
        logs.forEach((l) => {
          const data = decodeEventLog({
            abi: honeyV2Events,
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
              this.updateReserves(honeySwapPool)
              return
            }
          }

          const addReserves = (
            isMint: boolean,
            pool: HoneySwapPool,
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
            case HoneyFactoryEvents.HONEY_MINTED: {
              const honeySwapPool = this.getHoneySwapPool(data.args.asset)

              if (!honeySwapPool) {
                eventUnknown++
                logger.warning(`HoneySwap: Pool not found ${data.args.asset}`)
                break
              }

              addReserves(true, honeySwapPool, data.args.assetAmount)
              logger.info(`HoneySwapV2: Honey minted ${data.args.assetAmount}`)
              break
            }
            case HoneyFactoryEvents.HONEY_REDEEMED: {
              const honeySwapPool = this.getHoneySwapPool(data.args.asset)

              if (!honeySwapPool) {
                eventUnknown++
                logger.warning(`HoneySwap: Pool not found ${data.args.asset}`)
                break
              }

              addReserves(false, honeySwapPool, data.args.assetAmount)
              logger.info(`HoneySwapV2: Honey minted ${data.args.assetAmount}`)
              break
            }
            case HoneyFactoryEvents.MINT_RATE_SET:
              eventKnown++
              logger.extractorWarning(
                `HoneySwapV2: MintRateSet updated${data.args.asset} ${data.args.rate}`,
              )
              break
            case HoneyFactoryEvents.REDEEM_RATE_SET:
              eventKnown++
              logger.extractorWarning(
                `HoneySwapV2: MintRateSet updated${data.args.asset} ${data.args.rate}`,
              )
              break
            case HoneyFactoryEvents.VAULT_CREATED:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: new vault created`)
              break
            case HoneyFactoryEvents.BASKET_MODE_FORCED:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: basketmode setting updated`)
              break
            case HoneyFactoryEvents.DEPEG_OFFSETS_SET:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: depeg offsets updated`)
              break
            case HoneyFactoryEvents.GLOBAL_CAP_SET:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: global cap updated`)
              break
            case HoneyFactoryEvents.LIQUIDATED:
              eventUnknown++
              logger.extractorWarning(
                `HoneySwapV2: liquidation event triggered`,
              )
              break
            case HoneyFactoryEvents.LIQUIDATION_RATE_SET:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: liquidation rate updated`)
              break
            case HoneyFactoryEvents.LIQUIDATION_STATUS_SET:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: liquidation status updated`)
              break
            case HoneyFactoryEvents.MAX_FEED_DELAY_SET:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: max fee delay updated`)
              break
            case HoneyFactoryEvents.MINT_SHARES_TO_RECAPITALIZE_SET:
              eventUnknown++
              logger.extractorWarning(
                `HoneySwapV2: mint shares to recapitalize updated`,
              )
              break
            case HoneyFactoryEvents.RECAPITALIZED:
              eventUnknown++
              logger.extractorWarning(
                `HoneySwapV2: recapilalise event triggered`,
              )
              break
            case HoneyFactoryEvents.RECAPITALIZE_BALANCE_THRESHOLD_SET:
              eventUnknown++
              logger.extractorWarning(
                `HoneySwapV2: recapitalize balance thereshold updated`,
              )
              break
            case HoneyFactoryEvents.REFERENCE_COLLATERAL_SET:
              eventUnknown++
              logger.extractorWarning(
                `HoneySwapV2: reference collateral updated`,
              )
              break
            case HoneyFactoryEvents.RELATIVE_CAP_SET:
              eventUnknown++
              logger.extractorWarning(`HoneySwapV2: relative cap set`)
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
    honeySwapPool: HoneySwapPool,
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

  async updateReserves(honeySwapPool: HoneySwapPool) {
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

  getPoolsForTokens(tokensUnique: Token[]): {
    prefetched: HoneySwapPoolCodeV2[]
    fetching: any
  } {
    const prefetched: HoneySwapPoolCodeV2[] = []
    for (let i = 0; i < tokensUnique.length; ++i) {
      const t0 = tokensUnique[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = i + 1; j < tokensUnique.length; ++j) {
        const t1 = tokensUnique[j]

        const poolCode = this.getPoolForTokenPair(t0, t1)
        if (poolCode) prefetched.push(poolCode)
      }
    }
    return {
      prefetched,
      fetching: [],
    }
  }

  getPoolsBetweenTokenSets(
    tokensUnique1: Token[],
    tokensUnique2: Token[],
  ): {
    prefetched: HoneySwapPoolCodeV2[]
    fetching: any
  } {
    const prefetched: HoneySwapPoolCodeV2[] = []
    for (let i = 0; i < tokensUnique1.length; ++i) {
      const t0 = tokensUnique1[i]
      this.tokenManager.findToken(t0.address as Address) // to let save it in the cache
      for (let j = 0; j < tokensUnique2.length; ++j) {
        const t1 = tokensUnique2[j]

        const poolCode = this.getPoolForTokenPair(t0, t1)
        if (poolCode) prefetched.push(poolCode)
      }
    }
    return {
      prefetched,
      fetching: [],
    }
  }

  private getHoneySwapPool(asset: Address): HoneySwapPool | undefined {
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
          HoneyFactoryAbi,
          'numRegisteredAssets',
        )

      const { returnValues: registeredAssets } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          HoneyFactoryAbi,
          [...Array(Number(numAssets)).keys()].map((i) => [
            'registeredAssets',
            [i],
          ]),
        )

      const assets = registeredAssets as Address[]

      const { returnValues: vaultAddresses } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          HoneyFactoryAbi,
          assets.map((asset) => ['vaults', [asset]]),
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
          HoneyFactoryAbi,
          assets.map((asset) => ['mintRates', [asset]]),
        )

      const { returnValues: redeemRates } =
        await this.multiCallAggregator.callContractSameBlock(
          this.factory.honeyFactory,
          HoneyFactoryAbi,
          assets.map((asset) => ['redeemRates', [asset]]),
        )

      const {
        returnValues: [polFeeCollector, feeReceiver, priceOracle],
      } = await this.multiCallAggregator.callContractSameBlock(
        this.factory.honeyFactory,
        HoneyFactoryAbi,
        ['polFeeCollector', 'feeReceiver', 'priceOracle'].map((fnName) => [
          fnName,
          [],
        ]),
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
            false, // false for basket mode for now,
            polFeeCollector as Address,
            priceOracle as Address,
            feeReceiver as Address,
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
