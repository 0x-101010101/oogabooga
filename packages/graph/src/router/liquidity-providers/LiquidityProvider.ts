import { type Static, t } from '@oogabooga/core/elysia'
import { ChainId } from '../../chain/index.js'
import type { Token } from '../../currency/index.js'
import type { PoolCode } from '../pool-codes/index.js'

export const LIQUIDITY_PROVIDERS_BY_CHAIN = {
  [ChainId.BERACHAIN]: {
    KodiakV2: 'KodiakV2',
    KodiakV3: 'KodiakV3',
    Honeypot: 'Honeypot',
    NativeWrap: 'NativeWrap',
    HoneySwap: 'HoneySwap',
    Grizzly: 'Grizzly',
    Wasabee: 'Wasabee',
    Bulla: 'Bulla',
    Izumi: 'Izumi',
    Beradrome: 'Beradrome',
    Bex: 'Bex',
    Berps: 'Berps',
    Bend: 'Bend',
    Marginal: 'Marginal',
    Memeswap: 'Memeswap',
    Twin: 'Twin',
    BurrBearMultiStable: 'BurrBearMultiStable',
    BurrBearFx: 'BurrBearFX',
    BurrBearGeneralized: 'BurrBearGeneralized',
    WeBera: 'Webera',
    BerachainSwapWeighted: 'BeraswapWeighted',
    BerachainSwapComposableStable: 'BeraswapComposableStable',
    KodiakPanda: 'KodiakPanda',
    HoldStation: 'HoldStation',
    OrigamiIBGTVault: 'OrigamiIBGTVault',
    PendleSY: 'PendleSy',
    PendlePtMarket: 'PendlePtMarket',
    OpenStateIBGTVault: 'OpenStateIBGTVault',
    IBera: 'IBera',
    Obric: 'Obric',
    BrownFi: 'BrownFi',
    BrownFiV2: 'BrownFiV2',
    YBera: 'YBera',
    Nabla: 'Nabla',
    WooFi: 'WooFi',
    Curve: 'Curve',
    sWBera: 'sWBera',
    Euler: 'Euler',
    Winnieswap: 'Winnieswap',
    WBYUSD: 'WBYUSD',
    Burve: 'Burve',
    PBERA: 'pBERA',
    STPBERA: 'stpBERA',
    STLBGT: 'stLBGT',
    WIBGT: 'wiBGT',
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    KodiakV2: 'KodiakV2',
    KodiakV3: 'KodiakV3',
    NativeWrap: 'NativeWrap',
    Curve: 'Curve',
  },
  [ChainId.HYPER_EVM]: {
    HyperSwapV2: 'HyperSwapV2',
    HyperSwapV3: 'HyperSwapV3',
    LaminarV2: 'LaminarV2',
    LaminarV3: 'LaminarV3',
    HybraV3: 'HybraV3',
    GLiquid: 'GLiquid',
    Hypercat: 'Hypercat',
    NativeWrap: 'NativeWrap',
    ValantisKhype: 'ValantisKhype',
    ValantisSThype: 'ValantisSThype',
    KittenswapV3: 'KittenswapV3',
    KittenswapStable: 'KittenswapStable',
    KittenswapVolatile: 'KittenswapVolatile',
    KittenswapAlgebra: 'KittenswapAlgebra',
    HybraV2Stable: 'HybraV2Stable',
    HybraV2Volatile: 'HybraV2Volatile',
    ProjectXV3: 'ProjectXV3',
    Curve: 'CurveStableNG',
    RamsesV2Stable: 'RamsesV2Stable',
    RamsesV2Volatile: 'RamsesV2Volatile',
    RamsesV3: 'RamsesV3',
    BrownFiV2: 'BrownFiV2',
    CurveTwoCrypto: 'CurveTwoCrypto',
    Khype: 'Khype',
    LiquidCore: 'LiquidCore',
    LHype: 'LHype',
    STHype: 'STHype',
    WooFi: 'WooFi',
    HyperBeat: 'HyperBeat',
    HyperBeatStable: 'HyperBeatStable',
    HyperBrick: 'HyperBrick',
    BalancerV3Stable: 'BalancerV3Stable',
    HyperExchange: 'HyperExchange',
    HxFinance: 'HxFinance',
    PendleSY: 'PendleSy',
    PendlePtMarket: 'PendlePtMarket',
    Blueberry: 'Blueberry',
    WrappedHyperWave: 'WrappedHyperWave',
    HyperWaveHLP: 'HyperWaveHLP',
    WrappedHLP: 'WrappedHLP',
    UpHeavalV3: 'UpHeavalV3',
    UpHeavalV2: 'UpHeavalV2',
    BalancerV3Weighted: 'BalancerV3Weighted',
    UltrasolidV3: 'UltrasolidV3',
    UltrasolidV2: 'UltrasolidV2',
    Nabla: 'Nabla',
    VKHYPE: 'vkHYPE',
    Hybra4: 'HybraV4',
    NestV2Stable: 'NestV2Stable',
    NestV2Volatile: 'NestV2Volatile',
    NestV3: 'NestV3',
  },
  [ChainId.BOTANIX]: {
    NativeWrap: 'NativeWrap',
    BitzyV3: 'BitzyV3',
    STBTC: 'STBTC',
    Arch: 'Arch',
  },
  [ChainId.MONAD]: {
    NativeWrap: 'NativeWrap',
    PancakeSwapV2: 'PancakeSwapV2',
    UniswapV2: 'UniswapV2',
    OctoSwapV1: 'OctoSwapV1',
    PinotFinanceV2: 'PinotFinanceV2',
    PancakeSwapV3: 'PancakeSwapV3',
    UniswapV3: 'UniswapV3',
    PurpsV2: 'PurpsV2',
    DyorV2: 'DyorV2',
    CurveTwoCrypto: 'CurveTwoCrypto',
    Curve: 'CurveStableNG',
    SwyrlV3: 'SwyrlV3',
    OctoSwapV2: 'OctoSwapV2',
    MondayTradeV3: 'MondayTradeV3',
    PinotFinanceV3: 'PinotFinanceV3',
    LFJ: 'LFJ',
    BeanExchange: 'BeanExchange',
    Nabla: 'Nabla',
    BrownFiV2: 'BrownFiV2',
  },
} as const

export type ChainLiquidityProviders<T extends ChainId = ChainId> =
  T extends keyof typeof LIQUIDITY_PROVIDERS_BY_CHAIN
    ? (typeof LIQUIDITY_PROVIDERS_BY_CHAIN)[T][keyof (typeof LIQUIDITY_PROVIDERS_BY_CHAIN)[T]]
    : never

export function tLiquidityProvidersSchema(chainId: ChainId) {
  switch (chainId) {
    case ChainId.BERACHAIN: {
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    }
    case ChainId.BERACHAIN_BEPOLIA: {
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    }
    case ChainId.HYPER_EVM: {
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    }
    case ChainId.BOTANIX: {
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    }
    case ChainId.MONAD: {
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    }
    default: {
      throw chainId satisfies never
    }
  }
}

export function tLiquidityProvidersAllSchema() {
  return t.Union([
    t.Array(
      t.Enum({
        ...LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN],
        ...LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN_BEPOLIA],
        ...LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM],
      }),
    ),
  ])
}

export type LiquidityProviders = Static<
  ReturnType<typeof tLiquidityProvidersSchema>
>

export abstract class LiquidityProvider<T extends ChainId = ChainId> {
  chainId: T
  lastUpdateBlock = 0
  isTest = false
  readonly ON_DEMAND_POOLS_LIFETIME_IN_SECONDS = 60
  readonly FETCH_AVAILABLE_POOLS_AFTER_SECONDS = 900

  constructor(chainId: T, isTest = false) {
    this.chainId = chainId
    this.isTest = isTest
  }

  abstract getType(): ChainLiquidityProviders<T>

  /**
   * The name of liquidity provider to be used for pool naming. For example, '@oogabooga/graphSwap'
   */
  abstract getPoolProviderName(): string

  /**
   * Initiates event listeners for top pools
   */
  abstract startFetchPoolsData(): void

  /**
   * Fetches relevant pools for the given tokens
   * @param t0 Token
   * @param t1 Token
   */
  abstract fetchPoolsForToken(
    t0: Token,
    t1: Token,
    excludePools?: Set<string>,
  ): Promise<void>

  /**
   * Returns a list of PoolCode
   * @param t0 Token
   * @param t1 Token
   * @returns PoolCode[]
   */
  abstract getCurrentPoolList(t0: Token, t1: Token): PoolCode[]

  abstract stopFetchPoolsData(): void

  /**
   * Returns last processed block number
   * @returns last processed block number
   */
  getLastUpdateBlock(): number {
    return this.lastUpdateBlock
  }

  getTradeId = (t0: Token, t1: Token) =>
    [t0.address.toLowerCase(), t1.address.toLowerCase()]
      .sort((first, second) => (first > second ? -1 : 1))
      .join(':')
}
