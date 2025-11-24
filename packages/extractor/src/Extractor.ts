import EventEmitter from 'node:events'
import { logger } from '@oogabooga/core/logger'
import type { Token } from '@oogabooga/graph/currency'
import { PoolCode } from '@oogabooga/graph/router'
import type { Address, PublicClient } from 'viem'
import {
  AlgebraExtractor,
  AlgebraPoolWatcher,
  type FactoryAlgebra,
} from './Algebra'
import type { FactoryAlgebraDymamicFee } from './AlgebraDymamicFee'
import { AlgebraDymamicFeeExtractor } from './AlgebraDymamicFee'
import {
  BalancerV2ExtractorComposableStablePool,
  BalancerV2ExtractorFxPool,
  BalancerV2ExtractorWeightedPool,
  type FactoryBalancerV2,
} from './BalancerV2'
import {
  BalancerV3ExtractorStablePool,
  type FactoryBalancerV3,
  type FactoryBalancerV3Weighted,
} from './BalancerV3'
import { BalancerV3WeightedExtractor } from './BalancerV3/weighted/BalancerV3WeightedExtractor'
import { BeradromeExtractor, type FactoryBeradrome } from './BeradromeExtractor'
import { BerpExtractor, type FactoryBerp } from './BerpExtractor'
import { BexExtractor, type FactoryBex } from './Bex'
import { BlueberryExtractor, type FactoryBluebery } from './Blueberry'
import { BoringVaultExtractor } from './BoringVault/BoringVaultExtractor'
import type { FactoryBoringVault } from './BoringVault/types'
import { BrownFiExtractor, type BrownFiFactory } from './BrownFinance'
import { BrownFiV2Extractor, type BrownFiV2Factory } from './BrownFinanceV2'
import { BurveExtractor, type FactoryBurve } from './Burve'
import type { FactoryCurveStable } from './Curve'
import {
  CurveStableExtractor,
  CurveV2Extractor,
  type FactoryCurveV2,
} from './Curve'
import { ERC4626Extractor, type FactoryERC4626 } from './ERC4626'
import { GasPriceProvider } from './GasPriceProvider'
import {
  type FactoryHoneySwap,
  type FactoryHoneySwapV2,
  HoneySwapExtractor,
  HoneySwapExtractorV2,
} from './HoneySwap'
import { type FactoryHyperBrick, HyperBrickExtractor } from './HyperBrick'
import {
  type FactoryHyperBeat,
  HyperBeatStableVaultExtractor,
} from './HyperbeatStableVault'
import type { FactoryIBera } from './IBera'
import { IBeraExtractor } from './IBera'
import { type FactoryIzumi, IzumiExtractor, IzumiWatcher } from './Izumi'
import { type FactoryKHype, KhypeExtractor } from './Khype'
import { LHypeExtractor } from './Lhype/LHypeExtractor'
import type { FactoryLHype } from './Lhype/types.ts'
import { LogFilter2, LogFilterType } from './LogFilter2'
import { type FactoryMarginal, MarginalExtractor } from './Marginal'
import { MultiCallAggregator } from './MulticallAggregator'
import { type FactoryNabla, NablaExtractor } from './Nabla'
import { type FactoryObric, ObricExtractor } from './Obric'
import { type FactoryOrigamiV2, OrigamiV2Extractor } from './OrigamiV2'
import { type FactoryOpenState, OpenStateExtractor } from './OsBGT'
import { type FactoryPanda, PandaExtractor } from './Panda'
import { type FactoryPendle, PendleExtractor } from './Pendle'
import { PythPriceWatcher } from './PythPriceWatcher'
import {
  type FactoryStaticPool,
  StaticPoolExtractor,
} from './StaticPoolExtractor'
import { TokenManager } from './TokenManager'
import { type FactoryV2, UniV2Extractor } from './UniV2Extractor'
import { type FactoryV3, UniV3Extractor, UniV3PoolWatcher } from './UniV3'
import { poolReservesFilter } from './Utils'
import { type FactoryValantis, ValantisExtractor } from './Valantis'
import { type FactoryVelodrome, VelodromeExtractor } from './Velodrome'
import { type FactoryWeBera, WeBeraExtractor } from './WeBera'
import type { FactoryWoofi } from './Woofi'
import { WoofiExtractor } from './Woofi'

const DEFAULT_RPC_MAX_CALLS_IN_ONE_BATCH = 1000

export class BlockEmitter extends EventEmitter {}

export type ExtractorConfig = {
  enableLiquidityFilter: boolean
  client: PublicClient
  factoriesV2?: FactoryV2[]
  factoriesV3?: FactoryV3[]
  factoryBrownFi?: BrownFiFactory
  factoryBrownFiV2?: BrownFiV2Factory
  factoriesBerp?: FactoryBerp[]
  factoriesAlgebra?: FactoryAlgebra[]
  factoryAlgebraDynamicfee?: FactoryAlgebraDymamicFee[]
  factoriesIzumi?: FactoryIzumi[]
  // tickHelperContractIzumi: Address
  poolsBeradrome?: FactoryBeradrome[]
  factoriesBex?: FactoryBex[]
  factoryHoneySwap?: FactoryHoneySwap
  factoryHoneySwapV2?: FactoryHoneySwapV2
  factoryMarginal?: FactoryMarginal
  factoriesComposableStableBalancerV2?: FactoryBalancerV2[]
  factoriesFxBalancerV2?: FactoryBalancerV2[]
  factoriesWeightedBalancerV2?: FactoryBalancerV2[]
  factoryWeBera?: FactoryWeBera
  factoryPanda?: FactoryPanda
  factoryOrigamiV2?: FactoryOrigamiV2
  factoryPendle?: FactoryPendle
  extractorObric?: ObricExtractor
  factoryOpenState?: FactoryOpenState
  factoryIBera?: FactoryIBera
  factoryNabla?: FactoryNabla
  factoryBurve?: FactoryBurve
  factoryObric?: FactoryObric
  factoryStaticPool?: FactoryStaticPool
  factoryValantis?: FactoryValantis[]
  factoryVelodrome?: FactoryVelodrome[]
  factoryCurveStable?: FactoryCurveStable
  factoryWoofi?: FactoryWoofi
  factoryCurveV2?: FactoryCurveV2
  factoryERC4626?: FactoryERC4626
  factoryKhype?: FactoryKHype
  factoryLhype?: FactoryLHype
  factoriesBalancerV3StablePool?: FactoryBalancerV3[]
  factoryHyperBeatStable?: FactoryHyperBeat
  factoryHyperBrick?: FactoryHyperBrick
  factoryBlueberry?: FactoryBluebery
  factoryLfj?: FactoryHyperBrick
  factoryBeanExchange?: FactoryHyperBrick
  factoryBalancerV3Weighted?: FactoryBalancerV3Weighted
  boringVaultFactories?: FactoryBoringVault[]
  tickHelperContractV3: Address
  tickHelperContractAlgebra: Address
  OBReader: Address
  cacheDir: string
  logType?: LogFilterType
  logDepth: number
  logging?: boolean
  maxCallsInOneBatch?: number
  maxBatchesSimultaniously?: number
  debug?: boolean
  pythBaseEndpoint: string
  pythRetryInterval: number
  ponderSubgraphUrl: string
  redstoneBaseEndpoint: string
  redstoneRetryInterval: number
} & Record<string, unknown>

// TODO: cache for not-existed pools?
// TODO: to fill address cache from pool cache

// Usage recomendation:
//  - getPoolCodesForTokens/getPoolCodesForTokensAsync consumes much processor resources for new token sets -
//    about 50ms. Some quantity of routing requests can be processed on the same process as Extractor
//    But for significant loading it is better to deploy Extractor on a separate server
//    and have several servers for routing. Extractor server can provide all pools by getCurrentPoolCodes()
//  - direct logs (std output) to console
//  - direct warnings (std error) to a file
export class Extractor {
  client: PublicClient
  extractorV2?: UniV2Extractor
  extractorV3?: UniV3Extractor
  extractorBrownFi?: BrownFiExtractor
  extractorBrownFiV2?: BrownFiV2Extractor
  extractorAlg?: AlgebraExtractor
  extractorAlgebraDynamicfee?: AlgebraDymamicFeeExtractor
  extractorIz?: IzumiExtractor
  extractorBeradrome?: BeradromeExtractor
  extractorBerp?: BerpExtractor
  extractorBex?: BexExtractor
  extractorHoneySwap?: HoneySwapExtractor
  extractorHoneySwapV2?: HoneySwapExtractorV2
  extractorMarginal?: MarginalExtractor
  extractorComposableStableBalancerV2?: BalancerV2ExtractorComposableStablePool
  extractorFxPoolBalancerV2?: BalancerV2ExtractorFxPool
  extractorWeightedBalancerV2?: BalancerV2ExtractorWeightedPool
  extractorWeBera?: WeBeraExtractor
  extractorPanda?: PandaExtractor
  extractorOrigamiV2?: OrigamiV2Extractor
  extractorOpenState?: OpenStateExtractor
  extractorInfrared?: IBeraExtractor
  extractorPendle?: PendleExtractor
  extractorObric?: ObricExtractor
  extractorStaticPool?: StaticPoolExtractor
  extractorNabla?: NablaExtractor
  extractorValantis?: ValantisExtractor
  extractorVelodrome?: VelodromeExtractor
  extractorCurveStable?: CurveStableExtractor
  extractorWoofi?: WoofiExtractor
  extractorCurveV2?: CurveV2Extractor
  extractorERC4626?: ERC4626Extractor
  extractorKhype?: KhypeExtractor
  extractorLhype?: LHypeExtractor
  extractorHyperBeatStable?: HyperBeatStableVaultExtractor
  extractorHyperBrick?: HyperBrickExtractor
  extractorLfj?: HyperBrickExtractor
  extractorBeanExchange?: HyperBrickExtractor
  extractorBalancerV3StablePool?: BalancerV3ExtractorStablePool
  extractorBurve?: BurveExtractor
  extractorBlueberry?: BlueberryExtractor
  extractorBoringVault?: BoringVaultExtractor
  extractorBalancerV3Weighted?: BalancerV3WeightedExtractor
  multiCallAggregator: MultiCallAggregator
  tokenManager: TokenManager
  requestedPairs: Map<string, Set<string>> = new Map()
  readonly logFilter: LogFilter2
  blockEmitter: EventEmitter
  cacheDir: string
  logging?: boolean
  requestStartedNum = 0
  requestFinishedNum = 0
  requestFailedNum = 0
  debug?: boolean
  config: ExtractorConfig
  gasPriceProvider: GasPriceProvider
  priceWatcher: PythPriceWatcher
  prefetchComplete = false
  private memorySnapshots: Array<{
    timestamp: number
    memory: NodeJS.MemoryUsage
    label: string
  }> = []

  /// @param client
  /// @param factoriesV2 list of supported V2 factories
  /// @param factoriesV3 list of supported V3 factories
  /// @param tickHelperContract address of helper contract for pool's ticks download
  /// @param cacheDir directory for cache
  //                  IMPORTANT: Use different cacheDir for Extractors with the same chainId
  /// @param logDepth the depth of logs to keep in memory for reorgs
  /// @param logging to write logs in console or not
  constructor(args: ExtractorConfig) {
    this.config = args
    this.cacheDir = args.cacheDir
    this.logging = Boolean(args.logging)
    this.debug = Boolean(args.debug)
    this.client = args.client
    this.blockEmitter = new BlockEmitter()

    // Memory monitoring setup
    if (this.debug) {
      // Set up periodic memory monitoring
      setInterval(() => {
        const memUsage = this.getMemoryUsage()
        logger.info(
          `Extractor: Memory - Heap: ${memUsage.heapUsed}MB/${memUsage.heapTotal}MB, RSS: ${memUsage.rss}MB, External: ${memUsage.external}MB`,
        )
      }, 60000) // Every minute
    }

    this.multiCallAggregator = new MultiCallAggregator(
      args.client,
      args.maxCallsInOneBatch ?? DEFAULT_RPC_MAX_CALLS_IN_ONE_BATCH,
      args.maxBatchesSimultaniously ?? 0,
    )
    this.tokenManager = new TokenManager(
      this.multiCallAggregator,
      args.cacheDir,
      `tokens-${this.multiCallAggregator.chainId}`,
    )

    this.priceWatcher = new PythPriceWatcher(
      args.pythBaseEndpoint,
      args.pythRetryInterval,
    )

    this.gasPriceProvider = new GasPriceProvider(this.client)

    this.logFilter = new LogFilter2(
      this.client,
      args.logDepth,
      args.logType ?? LogFilterType.OneCall,
      this.blockEmitter,
      args.logging,
    )

    if (args.factoriesV2 && args.factoriesV2.length > 0)
      this.extractorV2 = new UniV2Extractor(
        this.client,
        args.factoriesV2,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoryBrownFi)
      this.extractorBrownFi = new BrownFiExtractor(
        this.client,
        args.factoryBrownFi,
        args.cacheDir,
        this.logFilter,
        this.priceWatcher,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoryBrownFiV2)
      this.extractorBrownFiV2 = new BrownFiV2Extractor(
        this.client,
        this.multiCallAggregator,
        args.factoryBrownFiV2,
        this.logFilter,
        this.priceWatcher,
        this.tokenManager,
      )
    if (args.factoriesV3 && args.factoriesV3.length > 0)
      this.extractorV3 = new UniV3Extractor(
        this.client,
        args.tickHelperContractV3,
        args.factoriesV3,
        args.cacheDir,
        this.logFilter,
        args.ponderSubgraphUrl,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesAlgebra && args.factoriesAlgebra.length > 0)
      this.extractorAlg = new AlgebraExtractor(
        this.client,
        args.tickHelperContractAlgebra,
        args.factoriesAlgebra,
        args.cacheDir,
        this.logFilter,
        args.ponderSubgraphUrl,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoryAlgebraDynamicfee) {
      this.extractorAlgebraDynamicfee = new AlgebraDymamicFeeExtractor(
        this.client,
        args.tickHelperContractAlgebra,
        args.factoryAlgebraDynamicfee,
        args.cacheDir,
        this.logFilter,
        args.ponderSubgraphUrl,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoriesIzumi && args.factoriesIzumi.length > 0)
      this.extractorIz = new IzumiExtractor(
        this.client,
        // args.tickHelperContractIzumi,
        args.factoriesIzumi,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )

    if (args.poolsBeradrome && args.poolsBeradrome.length > 0)
      this.extractorBeradrome = new BeradromeExtractor(
        this.client,
        args.poolsBeradrome,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesBex && args.factoriesBex.length > 0)
      this.extractorBex = new BexExtractor(
        this.client,
        args.factoriesBex,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    if (args.factoriesBerp && args.factoriesBerp.length > 0) {
      this.extractorBerp = new BerpExtractor(
        this.client,
        args.factoriesBerp,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryHoneySwap) {
      this.extractorHoneySwap = new HoneySwapExtractor(
        this.client,
        args.factoryHoneySwap,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryHoneySwapV2) {
      this.extractorHoneySwapV2 = new HoneySwapExtractorV2(
        this.client,
        args.factoryHoneySwapV2,
        args.cacheDir,
        this.logFilter,
        this.priceWatcher,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryMarginal) {
      this.extractorMarginal = new MarginalExtractor(
        this.client,
        args.factoryMarginal,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoriesComposableStableBalancerV2) {
      this.extractorComposableStableBalancerV2 =
        new BalancerV2ExtractorComposableStablePool(
          this.client,
          args.factoriesComposableStableBalancerV2,
          args.cacheDir,
          this.logFilter,
          this.tokenManager,
        )
    }
    if (args.factoriesFxBalancerV2) {
      this.extractorFxPoolBalancerV2 = new BalancerV2ExtractorFxPool(
        this.client,
        args.factoriesFxBalancerV2,
        args.cacheDir,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoriesWeightedBalancerV2) {
      this.extractorWeightedBalancerV2 = new BalancerV2ExtractorWeightedPool(
        this.client,
        args.factoriesWeightedBalancerV2,
        args.cacheDir,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryWeBera) {
      this.extractorWeBera = new WeBeraExtractor(
        this.client,
        args.factoryWeBera,
        args.cacheDir,
        this.logFilter,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryPanda) {
      this.extractorPanda = new PandaExtractor(
        this.client,
        args.factoryPanda,
        args.cacheDir,
        this.logFilter,
        args.OBReader,
        this.multiCallAggregator,
        this.tokenManager,
      )
    }
    if (args.factoryOrigamiV2) {
      this.extractorOrigamiV2 = new OrigamiV2Extractor(
        this.client,
        args.factoryOrigamiV2,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryPendle) {
      this.extractorPendle = new PendleExtractor(
        this.client,
        args.factoryPendle,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryOpenState) {
      this.extractorOpenState = new OpenStateExtractor(
        this.client,
        args.factoryOpenState,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryIBera) {
      this.extractorInfrared = new IBeraExtractor(
        this.client,
        args.factoryIBera,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryObric) {
      this.extractorObric = new ObricExtractor(
        this.client,
        args.factoryObric,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryStaticPool) {
      this.extractorStaticPool = new StaticPoolExtractor(
        this.tokenManager,
        args.factoryStaticPool,
      )
    }
    if (args.factoryNabla) {
      this.extractorNabla = new NablaExtractor(
        this.client,
        args.factoryNabla,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryValantis) {
      this.extractorValantis = new ValantisExtractor(
        this.client,
        this.logFilter,
        this.tokenManager,
        args.factoryValantis,
      )
    }
    if (args.factoryVelodrome) {
      this.extractorVelodrome = new VelodromeExtractor(
        this.client,
        args.factoryVelodrome,
        this.logFilter,
        this.tokenManager,
        this.cacheDir,
      )
    }
    if (args.factoryCurveStable) {
      this.extractorCurveStable = new CurveStableExtractor(
        this.client,
        args.factoryCurveStable,
        this.logFilter,
        this.tokenManager,
        args.OBReader,
      )
    }

    if (args.factoryWoofi) {
      this.extractorWoofi = new WoofiExtractor(
        this.client,
        args.factoryWoofi,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryCurveV2) {
      this.extractorCurveV2 = new CurveV2Extractor(
        this.client,
        args.factoryCurveV2,
        this.logFilter,
        this.tokenManager,
        args.OBReader,
      )
    }
    if (args.factoryERC4626) {
      this.extractorERC4626 = new ERC4626Extractor(
        this.client,
        args.factoryERC4626,
        this.tokenManager,
        this.blockEmitter,
        args.OBReader,
      )
    }
    if (args.factoryKhype) {
      this.extractorKhype = new KhypeExtractor(
        this.client,
        args.factoryKhype,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryLhype) {
      this.extractorLhype = new LHypeExtractor(
        this.client,
        args.factoryLhype,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryHyperBeatStable) {
      this.extractorHyperBeatStable = new HyperBeatStableVaultExtractor(
        this.client,
        args.factoryHyperBeatStable,
        this.logFilter,
        this.tokenManager,
        this.blockEmitter,
      )
    }
    if (args.factoryHyperBrick) {
      this.extractorHyperBrick = new HyperBrickExtractor(
        this.client,
        args.factoryHyperBrick,
        args.cacheDir,
        args.OBReader,
        this.logFilter,
        this.tokenManager,
      )
    }

    if (args.factoryLfj) {
      this.extractorLfj = new HyperBrickExtractor(
        this.client,
        args.factoryLfj,
        args.cacheDir,
        args.OBReader,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryBeanExchange) {
      this.extractorBeanExchange = new HyperBrickExtractor(
        this.client,
        args.factoryBeanExchange,
        args.cacheDir,
        args.OBReader,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoriesBalancerV3StablePool) {
      this.extractorBalancerV3StablePool = new BalancerV3ExtractorStablePool(
        this.client,
        args.factoriesBalancerV3StablePool,
        args.cacheDir,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryBalancerV3Weighted) {
      this.extractorBalancerV3Weighted = new BalancerV3WeightedExtractor(
        this.client,
        args.factoryBalancerV3Weighted,
        args.cacheDir,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryBurve) {
      this.extractorBurve = new BurveExtractor(
        this.client,
        args.factoryBurve,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.factoryBlueberry) {
      this.extractorBlueberry = new BlueberryExtractor(
        this.client,
        args.factoryBlueberry,
        this.logFilter,
        this.tokenManager,
      )
    }
    if (args.boringVaultFactories && args.boringVaultFactories.length > 0) {
      this.extractorBoringVault = new BoringVaultExtractor(
        this.client,
        args.boringVaultFactories,
        // this.redstonePriceWatcher,
        this.logFilter,
        this.tokenManager,
      )
    }
  }

  /// @param tokensBaseSet Prefetch all pools between these tokens
  /// @param tokensAdditionalSet Prefetch all pools between tokensBaseSet and tokensAdditionalSet
  async start(tokensBaseSet: Token[] = [], tokensAdditionalSet: Token[] = []) {
    this.logFilter.start()
    this.gasPriceProvider.start()
    this.tokenManager.addTokens([...tokensBaseSet, ...tokensAdditionalSet])

    await Promise.all(
      [
        this.extractorV2?.start(),
        this.extractorV3?.start(),
        this.extractorBrownFi?.start(),
        this.extractorBrownFiV2?.start(),
        this.extractorAlg?.start(),
        this.extractorAlgebraDynamicfee?.start(),
        this.extractorIz?.start(),
        this.extractorBeradrome?.start(),
        this.extractorBex?.start(),
        this.extractorBerp?.start(),
        this.extractorHoneySwap?.start(),
        this.extractorHoneySwapV2?.start(),
        this.extractorMarginal?.start(),
        this.extractorComposableStableBalancerV2?.start(),
        this.extractorFxPoolBalancerV2?.start(),
        this.extractorWeightedBalancerV2?.start(),
        this.extractorWeBera?.start(),
        this.extractorPanda?.start(),
        this.extractorOrigamiV2?.start(),
        this.extractorPendle?.start(),
        this.extractorOpenState?.start(),
        this.extractorInfrared?.start(),
        this.extractorObric?.start(),
        this.extractorStaticPool?.start(),
        this.extractorNabla?.start(),
        this.extractorValantis?.start(),
        this.extractorVelodrome?.start(),
        this.extractorCurveStable?.start(),
        this.extractorWoofi?.start(),
        this.extractorCurveV2?.start(),
        this.extractorERC4626?.start(),
        this.extractorKhype?.start(),
        this.extractorLhype?.start(),
        this.extractorHyperBeatStable?.start(),
        this.extractorHyperBrick?.start(),
        this.extractorBalancerV3StablePool?.start(),
        this.extractorBurve?.start(),
        this.extractorBlueberry?.start(),
        this.extractorBoringVault?.start(),
        this.extractorBalancerV3Weighted?.start(),
        this.extractorLfj?.start(),
        this.extractorBeanExchange?.start(),
      ].filter((e) => e !== undefined),
    )
    await this.prefetch(tokensBaseSet, tokensAdditionalSet)

    this.reportRequestStatistics()
    logger.info('✅Extractor started successfully')
    this.prefetchComplete = true
  }

  lastRequestStartedNum = 0
  rpcCalled = 0
  rpcProcessed = 0
  rpcFailed = 0
  rpcMCalled = 0
  rpcMProcessed = 0
  rpcMFailed = 0
  rpcTime = 0
  lastRequestLogTime = Date.now()
  reportRequestStatistics() {
    if (!this.logging) return
    //if (this.lastRequestStartedNum < this.requestStartedNum) {
    const now = Date.now()
    logger.extractorInfo(
      `${this.multiCallAggregator.chainId} Requests: ` +
        `${this.requestStartedNum} total, ` +
        `${this.requestStartedNum - this.requestFinishedNum} pending, ` +
        `${this.requestFailedNum} failed, ` +
        `${
          this.requestStartedNum - this.lastRequestStartedNum
        } in the last ${Math.round(
          (now - this.lastRequestLogTime) / 1000,
        )} sec`,
    )
    this.lastRequestStartedNum = this.requestStartedNum
    //}

    const processed =
      this.multiCallAggregator.totalCallsProcessed - this.rpcProcessed
    const processedM =
      this.multiCallAggregator.totalMCallsProcessed - this.rpcMProcessed
    logger.extractorInfo(
      `${this.multiCallAggregator.chainId} RPC last ${Math.round(
        (now - this.lastRequestLogTime) / 1000,
      )} sec: Calls` +
        ` +${this.multiCallAggregator.totalCalls - this.rpcCalled}` +
        ` -${processed}` +
        ` x${this.multiCallAggregator.totalCallsFailed - this.rpcFailed}` +
        ` p${
          this.multiCallAggregator.totalCalls -
          this.multiCallAggregator.totalCallsProcessed -
          this.multiCallAggregator.totalCallsFailed
        }` +
        ` ${
          processed > 0
            ? Math.round(
                (this.multiCallAggregator.totalTimeSpent - this.rpcTime) /
                  processed,
              )
            : 0
        }ms, MultiCalls` +
        ` +${this.multiCallAggregator.totalMCalls - this.rpcMCalled}` +
        ` -${processedM}` +
        ` x${this.multiCallAggregator.totalMCallsFailed - this.rpcMFailed}` +
        ` p${
          this.multiCallAggregator.totalMCalls -
          this.multiCallAggregator.totalMCallsProcessed -
          this.multiCallAggregator.totalMCallsFailed
        }` +
        ` ${
          processedM > 0
            ? Math.round(
                (this.multiCallAggregator.totalTimeSpent - this.rpcTime) /
                  processedM,
              )
            : 0
        }ms`,
    )
    this.rpcCalled = this.multiCallAggregator.totalCalls
    this.rpcProcessed = this.multiCallAggregator.totalCallsProcessed
    this.rpcFailed = this.multiCallAggregator.totalCallsFailed
    this.rpcMCalled = this.multiCallAggregator.totalMCalls
    this.rpcMProcessed = this.multiCallAggregator.totalMCallsProcessed
    this.rpcMFailed = this.multiCallAggregator.totalMCallsFailed
    this.rpcTime = this.multiCallAggregator.totalTimeSpent

    this.lastRequestLogTime = now
    setTimeout(() => this.reportRequestStatistics(), 60_000)
  }

  // downloads pools for all pairs from tokensBaseSet and between tokensBaseSet and tokensAdditionalSet
  async prefetch(
    tokensBaseSet: Token[],
    tokensAdditionalSet: Token[],
  ): Promise<void> {
    ++this.requestStartedNum

    if (this.debug) {
      this.takeMemorySnapshot('prefetch-start')
    }

    try {
      const baseMap = new Map<string, Token>()
      tokensBaseSet.forEach((t) => {
        baseMap.set(t.address, t)
      })
      const baseUnique = Array.from(baseMap.values())

      const addMap = new Map<string, Token>()
      tokensAdditionalSet.forEach((t) => {
        if (baseMap.get(t.address) === undefined) addMap.set(t.address, t)
      })
      const addUnique = Array.from(addMap.values())

      let fetching: Promise<unknown>[] = []

      if (this.extractorV2) {
        fetching = fetching.concat(
          this.extractorV2.getPoolsForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorV2.getPoolsBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorV3) {
        fetching = fetching.concat(
          this.extractorV3.getWatchersForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorV3.getWatchersBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorBrownFi) {
        fetching = fetching.concat(
          this.extractorBrownFi.getPoolsForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorBrownFi.getPoolsBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorAlg) {
        fetching = fetching.concat(
          this.extractorAlg.getWatchersForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorAlg.getWatchersBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorAlgebraDynamicfee) {
        fetching = fetching.concat(
          this.extractorAlgebraDynamicfee.getWatchersForTokens(baseUnique)
            .fetching,
        )
        fetching = fetching.concat(
          this.extractorAlgebraDynamicfee.getWatchersBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      if (this.extractorIz) {
        fetching = fetching.concat(
          this.extractorIz.getWatchersForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorIz.getWatchersBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorBeradrome) {
        fetching = fetching.concat(
          this.extractorBeradrome.getPoolsForTokens(baseUnique).fetching,
        )
        fetching = fetching.concat(
          this.extractorBeradrome.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      if (this.extractorMarginal) {
        fetching.push(
          this.extractorMarginal.getPoolsForTokens(baseUnique).fetching,
        )
        fetching.push(
          this.extractorMarginal.getPoolsBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorPanda) {
        fetching.push(
          this.extractorPanda.getPoolsForTokens(baseUnique, addUnique).fetching,
        )
        fetching.push(
          this.extractorPanda.getPoolsBetweenTokenSets(baseUnique, addUnique)
            .fetching,
        )
      }
      if (this.extractorComposableStableBalancerV2) {
        fetching.push(
          this.extractorComposableStableBalancerV2.getPoolsForTokens(baseUnique)
            .fetching,
        )
        fetching.push(
          this.extractorComposableStableBalancerV2.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      if (this.extractorFxPoolBalancerV2) {
        fetching.push(
          this.extractorFxPoolBalancerV2.getPoolsForTokens(baseUnique).fetching,
        )
        fetching.push(
          this.extractorFxPoolBalancerV2.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      if (this.extractorWeightedBalancerV2) {
        fetching.push(
          this.extractorWeightedBalancerV2.getPoolsForTokens(baseUnique)
            .fetching,
        )
        fetching.push(
          this.extractorWeightedBalancerV2.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }
      // Bex no prefetch required
      // Berp no prefetch required
      // HoneySwap no prefetch required
      // WeBera no prefetch required
      // Panda no prefetch required
      // OrigamiV2 no prefetch required
      // Pendle no prefetch required
      // Obric no prefetch
      // StaticPools no prefretch
      // ERC4626 no prefetch
      if (this.extractorVelodrome) {
        fetching.push(
          ...this.extractorVelodrome.getPoolsForTokens(baseUnique).fetching,
        )
        // AddUnique no longer needed
      }

      if (this.extractorBalancerV3StablePool) {
        fetching.push(
          this.extractorBalancerV3StablePool.getPoolsForTokens(baseUnique)
            .fetching,
        )
        fetching.push(
          this.extractorBalancerV3StablePool.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }

      if (this.extractorBalancerV3Weighted) {
        fetching.push(
          this.extractorBalancerV3Weighted.getPoolsForTokens(baseUnique)
            .fetching,
        )
        fetching.push(
          this.extractorBalancerV3Weighted.getPoolsBetweenTokenSets(
            baseUnique,
            addUnique,
          ).fetching,
        )
      }

      await Promise.allSettled(fetching)
      ++this.requestFinishedNum
      if (this.debug) {
        this.takeMemorySnapshot('prefetch-end')
        this.logMemoryDiff('prefetch-start', 'prefetch-end')
      }
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      if (this.debug) {
        this.takeMemorySnapshot('prefetch-error')
      }
      throw e
    }
  }

  addRequestedPair(t0: Token, t1: Token) {
    if (t0.address > t1.address) {
      const t = t0
      t0 = t1
      t1 = t
    }
    const set = this.requestedPairs.get(t0.address)
    if (set === undefined)
      this.requestedPairs.set(t0.address, new Set([t1.address]))
    else set.add(t1.address)
  }

  async getPoolCodesBetweenTokenSets(
    tokens1: Token[],
    tokens2: Token[],
  ): Promise<PoolCode[]> {
    ++this.requestStartedNum
    try {
      const map1 = new Map<string, Token>()
      tokens1.forEach((t) => {
        map1.set(t.address, t)
      })
      const tokens1Unique = Array.from(map1.values())

      const map2 = new Map<string, Token>()
      tokens2.forEach((t) => {
        if (map1.get(t.address) === undefined) map2.set(t.address, t)
      })
      const tokens2Unique = Array.from(map2.values())

      let prefetchedAll: (PoolCode | undefined)[] = []
      let fetchingAll: Promise<unknown>[] = []

      if (this.extractorV2) {
        const { prefetched, fetching } =
          this.extractorV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorV3) {
        const { prefetched, fetching } =
          this.extractorV3.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBrownFi) {
        const { prefetched, fetching } =
          this.extractorBrownFi.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorAlg) {
        const { prefetched, fetching } =
          this.extractorAlg.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorAlgebraDynamicfee) {
        const { prefetched, fetching } =
          this.extractorAlgebraDynamicfee.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorIz) {
        const { prefetched, fetching } =
          this.extractorIz.getWatchersBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(
          prefetched.map((w) => w.getPoolCode()),
        )
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBeradrome) {
        const { prefetched, fetching } =
          this.extractorBeradrome.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBex) {
        const { prefetched, fetching } =
          this.extractorBex.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorBerp) {
        const { prefetched, fetching } =
          this.extractorBerp.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorHoneySwap) {
        const { prefetched, fetching } =
          this.extractorHoneySwap.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll = fetchingAll.concat(fetching)
      }
      if (this.extractorMarginal) {
        const { prefetched, fetching } =
          this.extractorMarginal.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }
      if (this.extractorComposableStableBalancerV2) {
        const { prefetched, fetching } =
          this.extractorComposableStableBalancerV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }
      if (this.extractorFxPoolBalancerV2) {
        const { prefetched, fetching } =
          this.extractorFxPoolBalancerV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }
      if (this.extractorWeightedBalancerV2) {
        const { prefetched, fetching } =
          this.extractorWeightedBalancerV2.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }
      if (this.extractorWeBera) {
        const { prefetched } = this.extractorWeBera.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorPanda) {
        const { prefetched } = this.extractorPanda.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorOrigamiV2) {
        const { prefetched } = this.extractorOrigamiV2.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorPendle) {
        const { prefetched } = this.extractorPendle.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorOpenState) {
        const { prefetched } = this.extractorOpenState.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorInfrared) {
        const { prefetched } = this.extractorInfrared.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorObric) {
        const { prefetched } = this.extractorObric.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorStaticPool) {
        const { prefetched } =
          this.extractorStaticPool.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorNabla) {
        const { prefetched } = this.extractorNabla.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorVelodrome) {
        const { prefetched, fetching } =
          this.extractorVelodrome.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(...fetching)
      }

      if (this.extractorCurveStable) {
        const { prefetched } =
          this.extractorCurveStable.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }

      if (this.extractorCurveV2) {
        const { prefetched } = this.extractorCurveV2.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      // No need for erc4626

      if (this.extractorKhype) {
        const { prefetched } = this.extractorKhype.getPoolsBetweenTokenSets(
          tokens1Unique,
          tokens2Unique,
        )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }
      if (this.extractorHyperBeatStable) {
        const { prefetched } =
          this.extractorHyperBeatStable.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
      }

      if (this.extractorBalancerV3StablePool) {
        const { prefetched, fetching } =
          this.extractorBalancerV3StablePool.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }

      if (this.extractorBalancerV3Weighted) {
        const { prefetched, fetching } =
          this.extractorBalancerV3Weighted.getPoolsBetweenTokenSets(
            tokens1Unique,
            tokens2Unique,
          )
        prefetchedAll = prefetchedAll.concat(prefetched)
        fetchingAll.push(fetching)
      }

      const fetchedAll = await Promise.allSettled(fetchingAll)
      const res = prefetchedAll
        .concat(
          fetchedAll.flatMap((p) => {
            if (p.status === 'fulfilled') {
              const value = p.value
              // Extract watchers
              if (value === undefined) return undefined
              if (value instanceof PoolCode) return value
              if (value instanceof IzumiWatcher) return value.getPoolCode()
              if (value instanceof UniV3PoolWatcher) return value.getPoolCode()
              if (value instanceof AlgebraPoolWatcher)
                return value.getPoolCode()
              if (Array.isArray(value)) {
                return value.map((v) => {
                  if (v === undefined) return undefined
                  if (v instanceof PoolCode) return v
                  return undefined
                })
              }
              // Fallback return for any unhandled cases
              return undefined
            }
            // Return undefined for rejected promises
            return undefined
          }),
        )
        .filter((p) => p !== undefined) as PoolCode[]

      tokens1Unique.forEach((t0) => {
        tokens2Unique.forEach((t1) => {
          this.addRequestedPair(t0, t1)
        })
      })
      ++this.requestFinishedNum
      return res
    } catch (e) {
      ++this.requestFinishedNum
      ++this.requestFailedNum
      throw e
    }
  }

  getCurrentPoolCodes(): PoolCode[] {
    const pools2 = this.extractorV2
      ? this.extractorV2.getCurrentPoolCodes()
      : []
    const pools3 = this.extractorV3
      ? this.extractorV3.getCurrentPoolCodes()
      : []
    const poolsBrownFi = this.extractorBrownFi
      ? this.extractorBrownFi.getCurrentPoolCodes()
      : []
    const poolsBrownFiV2 = this.extractorBrownFiV2
      ? this.extractorBrownFiV2.getCurrentPoolCodes()
      : []
    const poolsAlg = this.extractorAlg
      ? this.extractorAlg.getCurrentPoolCodes()
      : []
    const poolsAlgebraDynamicfee = this.extractorAlgebraDynamicfee
      ? this.extractorAlgebraDynamicfee.getCurrentPoolCodes()
      : []
    const poolsIz = this.extractorIz
      ? this.extractorIz.getCurrentPoolCodes()
      : []
    const poolsBeradrome = this.extractorBeradrome
      ? this.extractorBeradrome.getCurrentPoolCodes()
      : []
    const poolsBex = this.extractorBex
      ? this.extractorBex.getCurrentPoolCodes()
      : []
    const poolsBerp = this.extractorBerp
      ? this.extractorBerp.getCurrentPoolCodes()
      : []
    const poolsHoneySwap = this.extractorHoneySwap
      ? this.extractorHoneySwap.getCurrentPoolCodes()
      : []
    const poolsHoneySwapV2 = this.extractorHoneySwapV2
      ? this.extractorHoneySwapV2.getCurrentPoolCodes()
      : []
    const poolsMarginal = this.extractorMarginal
      ? this.extractorMarginal.getCurrentPoolCodes()
      : []
    const poolComposableStableBalancerV2 = this
      .extractorComposableStableBalancerV2
      ? this.extractorComposableStableBalancerV2.getCurrentPoolCodes()
      : []
    const poolFxBalancerV2 = this.extractorFxPoolBalancerV2
      ? this.extractorFxPoolBalancerV2.getCurrentPoolCodes()
      : []
    const poolsWeightedBalancerV2 = this.extractorWeightedBalancerV2
      ? this.extractorWeightedBalancerV2.getCurrentPoolCodes()
      : []
    const poolsWeBera = this.extractorWeBera?.getCurrentPoolCodes() ?? []
    const poolsPanda = this.extractorPanda?.getCurrentPoolCodes() ?? []
    const poolsOrigamiV2 = this.extractorOrigamiV2?.getCurrentPoolCodes() ?? []
    const poolsPendle = this.extractorPendle?.getCurrentPoolCodes() ?? []
    const poolsOsBGT = this.extractorOpenState?.getCurrentPoolCodes() ?? []
    const poolsInfrared = this.extractorInfrared?.getCurrentPoolCodes() ?? []
    const poolsObric = this.extractorObric?.getCurrentPoolCodes() ?? []
    const poolsStatic = this.extractorStaticPool?.getCurrentPoolCodes() ?? []
    const poolsNabla = this.extractorNabla?.getCurrentPoolCodes() ?? []
    const poolsValantis = this.extractorValantis?.getCurrentPoolCodes() ?? []
    const poolsVelodrome = this.extractorVelodrome?.getCurrentPoolCodes() ?? []
    const poolsCurveStable =
      this.extractorCurveStable?.getCurrentPoolCodes() ?? []
    const poolsWoofi = this.extractorWoofi?.getCurrentPoolCodes() ?? []
    const poolsCurveV2 = this.extractorCurveV2?.getCurrentPoolCodes() ?? []
    const poolsERC4626 = this.extractorERC4626?.getCurrentPoolCodes() ?? []
    const poolskHype = this.extractorKhype?.getCurrentPoolCodes() ?? []
    const poolsLHype = this.extractorLhype?.getCurrentPoolCodes() ?? []
    const poolsHyperBeatStable =
      this.extractorHyperBeatStable?.getCurrentPoolCodes() ?? []
    const poolsHyperBrick =
      this.extractorHyperBrick?.getCurrentPoolCodes() ?? []
    const poolsBalancerV3Stable =
      this.extractorBalancerV3StablePool?.getCurrentPoolCodes() ?? []
    const poolsBurve = this.extractorBurve?.getCurrentPoolCodes() ?? []
    const poolsBlueberry = this.extractorBlueberry?.getCurrentPoolCodes() ?? []
    const poolsBoringVault =
      this.extractorBoringVault?.getCurrentPoolCodes() ?? []
    const poolsBalV3Weighted =
      this.extractorBalancerV3Weighted?.getCurrentPoolCodes() ?? []
    const poolsLfj = this.extractorLfj?.getCurrentPoolCodes() ?? []
    const poolsBeanExchange =
      this.extractorBeanExchange?.getCurrentPoolCodes() ?? []

    return pools2
      .concat(pools3)
      .concat(poolsAlg)
      .concat(poolsAlgebraDynamicfee)
      .concat(poolsIz)
      .concat(poolsBeradrome)
      .concat(poolsBex)
      .concat(poolsBerp)
      .concat(poolsHoneySwap)
      .concat(poolsHoneySwapV2)
      .concat(poolsMarginal)
      .concat(poolComposableStableBalancerV2)
      .concat(poolFxBalancerV2)
      .concat(poolsWeightedBalancerV2)
      .concat(poolsWeBera)
      .concat(poolsPanda)
      .concat(poolsOrigamiV2)
      .concat(poolsPendle)
      .concat(poolsOsBGT)
      .concat(poolsInfrared)
      .concat(poolsObric)
      .concat(poolsBrownFi)
      .concat(poolsBrownFiV2)
      .concat(poolsStatic)
      .concat(poolsNabla)
      .concat(poolsValantis)
      .concat(poolsVelodrome)
      .concat(poolsCurveStable)
      .concat(poolsWoofi)
      .concat(poolsCurveV2)
      .concat(poolsERC4626)
      .concat(poolskHype)
      .concat(poolsLHype)
      .concat(poolsHyperBeatStable)
      .concat(poolsHyperBrick)
      .concat(poolsBalancerV3Stable)
      .concat(poolsBurve)
      .concat(poolsBlueberry)
      .concat(poolsBoringVault)
      .concat(poolsBalV3Weighted)
      .concat(poolsLfj)
      .concat(poolsBeanExchange)
      .filter(this.addPoolLiquidityFilter)
  }

  // side effect: updated pools list is cleared
  getCurrentPoolCodesUpdate(): PoolCode[] {
    const pools2 = this.extractorV2?.getUpdatedPoolCodes() ?? []
    const pools3 = this.extractorV3?.getUpdatedPoolCodes() ?? []
    const poolsAlg = this.extractorAlg?.getUpdatedPoolCodes() ?? []
    const poolsAlgebraDynamicfee =
      this.extractorAlgebraDynamicfee?.getUpdatedPoolCodes() ?? []
    // TODO: add updated pool codes for Izumi
    // TODO: add updated pool codes for Beradrome
    // TODO: addd updated pool codes for Bex
    // TODO: add updated pool codes for Berp
    // TODO: add updated pool codes for HoneySwap
    // TODO: add updated pool codes for Marginal
    // TODO: add updated pool codes for ComposableStableBalancerV2
    // TODO: add updated pool codes for FxBalancerV2
    // TODO: add updated pool codes for WeightedBalancerV2
    // TODO: add updated pool codes for WeBera
    // TODO: add updated pool codes for Panda
    // TODO: add updated pool codes for OrigamiV2
    // TODO: add updated pool codes for Pendle
    return pools2
      .concat(pools3)
      .concat(poolsAlg)
      .concat(poolsAlgebraDynamicfee)
      .filter(this.addPoolLiquidityFilter)
  }

  private addPoolLiquidityFilter = (p: PoolCode) => {
    if (!this.config.enableLiquidityFilter) return true
    if (p.pool.alwaysAppropriateForPricing()) return true
    return poolReservesFilter(p)
  }

  isStarted(): boolean {
    if (!this.prefetchComplete) return false
    if (!this.gasPriceProvider.ready()) return false
    if (this.extractorV2 && !this.extractorV2.isStarted()) return false
    if (this.extractorBrownFi && !this.extractorBrownFi.isStarted())
      return false
    if (this.extractorBrownFiV2 && !this.extractorBrownFiV2.isStarted())
      return false
    if (this.extractorV3 && !this.extractorV3.isStarted()) return false
    if (this.extractorAlg && !this.extractorAlg.isStarted()) return false
    if (
      this.extractorAlgebraDynamicfee &&
      !this.extractorAlgebraDynamicfee.isStarted()
    )
      return false
    if (this.extractorIz && !this.extractorIz.isStarted()) return false
    if (this.extractorBeradrome && !this.extractorBeradrome.isStarted())
      return false
    if (this.extractorBex && !this.extractorBex.isStarted) return false
    if (this.extractorBerp && !this.extractorBerp.isStarted) return false
    if (this.extractorHoneySwap && !this.extractorHoneySwap.isStarted)
      return false
    if (this.extractorHoneySwapV2 && !this.extractorHoneySwapV2.isStarted)
      return false
    if (this.extractorMarginal && !this.extractorMarginal.isStarted)
      return false
    if (
      this.extractorComposableStableBalancerV2 &&
      !this.extractorComposableStableBalancerV2.isStarted
    )
      return false
    if (
      this.extractorFxPoolBalancerV2 &&
      !this.extractorFxPoolBalancerV2.isStarted
    )
      return false
    if (
      this.extractorWeightedBalancerV2 &&
      !this.extractorWeightedBalancerV2.isStarted
    )
      return false
    if (this.extractorWeBera && !this.extractorWeBera.isStarted) return false
    if (this.extractorPanda && !this.extractorPanda.isStarted) return false
    if (this.extractorOpenState && !this.extractorOpenState.isStarted)
      return false
    if (this.extractorOrigamiV2 && !this.extractorOrigamiV2.isStarted)
      return false
    if (this.extractorPendle && !this.extractorPendle.isStarted) return false
    if (this.extractorInfrared && !this.extractorInfrared.isStarted)
      return false
    if (this.extractorObric && !this.extractorObric.isStarted) return false
    if (this.extractorStaticPool && !this.extractorStaticPool.isStarted)
      return false
    if (this.extractorNabla && !this.extractorNabla.isStarted) return false
    if (this.extractorValantis && !this.extractorValantis.isStarted())
      return false
    if (this.extractorVelodrome && !this.extractorVelodrome.isStarted())
      return false
    if (this.extractorCurveStable && !this.extractorCurveStable.isStarted())
      return false
    if (this.extractorWoofi && !this.extractorWoofi.isStarted) return false
    if (this.extractorCurveV2 && !this.extractorCurveV2.isStarted())
      return false
    if (this.extractorERC4626 && !this.extractorERC4626.isStarted())
      return false
    if (this.extractorKhype && !this.extractorKhype.isStarted()) return false
    if (this.extractorLhype && !this.extractorLhype.isStarted()) return false
    if (
      this.extractorHyperBeatStable &&
      !this.extractorHyperBeatStable.isStarted()
    )
      return false
    if (this.extractorHyperBrick && !this.extractorHyperBrick.isStarted())
      return false

    if (
      this.extractorBalancerV3StablePool &&
      !this.extractorBalancerV3StablePool.isStarted()
    )
      return false

    if (
      this.extractorBalancerV3StablePool &&
      !this.extractorBalancerV3StablePool.isStarted()
    )
      return false
    if (this.extractorBurve && !this.extractorBurve.isStarted) return false
    if (this.extractorBlueberry && !this.extractorBlueberry.isStarted)
      return false
    if (this.extractorBoringVault && !this.extractorBoringVault.isStarted())
      return false
    if (
      this.extractorBalancerV3Weighted &&
      !this.extractorBalancerV3Weighted.isStarted()
    )
      return false
    if (this.extractorLfj && !this.extractorLfj.isStarted()) return false
    if (this.extractorBeanExchange && !this.extractorBeanExchange.isStarted())
      return false

    return true
  }

  /*
  Only meant for dev debugging purposes.
  */
  getCurrentPoolState() {
    return {
      curveStable: Array.from(
        this.extractorCurveStable?.getCurrentPoolsState() || [],
      ),
      curveV2: Array.from(this.extractorCurveV2?.getCurrentPoolsState() || []),
    }
  }

  /*
  Memory profiling methods for debugging
  */
  takeMemorySnapshot(label: string) {
    if (this.debug) {
      const memory = process.memoryUsage()
      this.memorySnapshots.push({
        timestamp: Date.now(),
        memory,
        label,
      })

      if (this.memorySnapshots.length > 50) {
        this.memorySnapshots = this.memorySnapshots.slice(-50)
      }

      logger.info(
        `Extractor: Memory snapshot '${label}' - Heap: ${Math.round(memory.heapUsed / 1024 / 1024)}MB, RSS: ${Math.round(memory.rss / 1024 / 1024)}MB`,
      )
    }
  }

  logMemoryDiff(startLabel: string, endLabel: string) {
    if (!this.debug) return

    const start = this.memorySnapshots.find((s) => s.label === startLabel)
    const end = this.memorySnapshots.find((s) => s.label === endLabel)

    if (!start || !end) return

    const heapDiff = Math.round(
      (end.memory.heapUsed - start.memory.heapUsed) / 1024 / 1024,
    )
    const rssDiff = Math.round(
      (end.memory.rss - start.memory.rss) / 1024 / 1024,
    )
    const externalDiff = Math.round(
      (end.memory.external - start.memory.external) / 1024 / 1024,
    )

    logger.info(
      `Extractor: Memory diff ${startLabel} -> ${endLabel}: Heap: ${heapDiff > 0 ? '+' : ''}${heapDiff}MB, RSS: ${rssDiff > 0 ? '+' : ''}${rssDiff}MB, External: ${externalDiff > 0 ? '+' : ''}${externalDiff}MB`,
    )
  }

  getMemoryUsage() {
    const usage = process.memoryUsage()
    return {
      rss: Math.round(usage.rss / 1024 / 1024), // MB
      heapUsed: Math.round(usage.heapUsed / 1024 / 1024), // MB
      heapTotal: Math.round(usage.heapTotal / 1024 / 1024), // MB
      external: Math.round(usage.external / 1024 / 1024), // MB
      arrayBuffers: Math.round(usage.arrayBuffers / 1024 / 1024), // MB
    }
  }

  getMemorySnapshots() {
    return this.memorySnapshots.map((s) => ({
      label: s.label,
      timestamp: s.timestamp,
      heapUsed: Math.round(s.memory.heapUsed / 1024 / 1024),
      rss: Math.round(s.memory.rss / 1024 / 1024),
      external: Math.round(s.memory.external / 1024 / 1024),
    }))
  }
}
