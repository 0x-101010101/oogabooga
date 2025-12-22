import { type Static, t } from '@oogabooga/core/elysia'
import { ChainId } from '../../chain/index.js'
import type { Token } from '../../currency/index.js'
import type { PoolCode } from '../pool-codes/index.js'

export const LiquidityProviderName = {
  NativeWrap: 'NativeWrap',
  Nabla: 'Nabla',
  BrownFi: 'BrownFi',
  BrownFiV2: 'BrownFiV2',
  WooFi: 'WooFi',
  Curve: 'Curve',
  CurveStableNG: 'CurveStableNG',
  CurveTwoCrypto: 'CurveTwoCrypto',
  PendleSy: 'PendleSy',
  PendlePtMarket: 'PendlePtMarket',
  Izumi: 'Izumi',
  KodiakV2: 'KodiakV2',
  KodiakV3: 'KodiakV3',
  KodiakPanda: 'KodiakPanda',
  Honeypot: 'Honeypot',
  HoneySwap: 'HoneySwap',
  Grizzly: 'Grizzly',
  Wasabee: 'Wasabee',
  Bulla: 'Bulla',
  Beradrome: 'Beradrome',
  Bex: 'Bex',
  Berps: 'Berps',
  Bend: 'Bend',
  Marginal: 'Marginal',
  Memeswap: 'Memeswap',
  Twin: 'Twin',
  BurrBearMultiStable: 'BurrBearMultiStable',
  BurrBearFX: 'BurrBearFX',
  BurrBearGeneralized: 'BurrBearGeneralized',
  Webera: 'Webera',
  BeraswapWeighted: 'BeraswapWeighted',
  BeraswapComposableStable: 'BeraswapComposableStable',
  HoldStation: 'HoldStation',
  OrigamiIBGTVault: 'OrigamiIBGTVault',
  OpenStateIBGTVault: 'OpenStateIBGTVault',
  IBera: 'IBera',
  Obric: 'Obric',
  YBera: 'YBera',
  sWBera: 'sWBera',
  Euler: 'Euler',
  Winnieswap: 'Winnieswap',
  WBYUSD: 'WBYUSD',
  Burve: 'Burve',
  pBERA: 'pBERA',
  stpBERA: 'stpBERA',
  stLBGT: 'stLBGT',
  wiBGT: 'wiBGT',
  HyperSwapV2: 'HyperSwapV2',
  HyperSwapV3: 'HyperSwapV3',
  LaminarV2: 'LaminarV2',
  LaminarV3: 'LaminarV3',
  HybraV3: 'HybraV3',
  HybraV4: 'HybraV4',
  HybraV2Stable: 'HybraV2Stable',
  HybraV2Volatile: 'HybraV2Volatile',
  GLiquid: 'GLiquid',
  Hypercat: 'Hypercat',
  ValantisKhype: 'ValantisKhype',
  ValantisSThype: 'ValantisSThype',
  KittenswapV3: 'KittenswapV3',
  KittenswapStable: 'KittenswapStable',
  KittenswapVolatile: 'KittenswapVolatile',
  KittenswapAlgebra: 'KittenswapAlgebra',
  LiquidCore: 'LiquidCore',
  ProjectXV3: 'ProjectXV3',
  RamsesV2Stable: 'RamsesV2Stable',
  RamsesV2Volatile: 'RamsesV2Volatile',
  RamsesV3: 'RamsesV3',
  Khype: 'Khype',
  LHype: 'LHype',
  STHype: 'STHype',
  vkHYPE: 'vkHYPE',
  HyperBeat: 'HyperBeat',
  HyperBeatStable: 'HyperBeatStable',
  HyperBrick: 'HyperBrick',
  BalancerV3Stable: 'BalancerV3Stable',
  BalancerV3Weighted: 'BalancerV3Weighted',
  HyperExchange: 'HyperExchange',
  HxFinance: 'HxFinance',
  Blueberry: 'Blueberry',
  WrappedHyperWave: 'WrappedHyperWave',
  HyperWaveHLP: 'HyperWaveHLP',
  WrappedHLP: 'WrappedHLP',
  UpHeavalV3: 'UpHeavalV3',
  UpHeavalV2: 'UpHeavalV2',
  UltrasolidV3: 'UltrasolidV3',
  UltrasolidV2: 'UltrasolidV2',
  NestV2Stable: 'NestV2Stable',
  NestV2Volatile: 'NestV2Volatile',
  NestV3: 'NestV3',
  BitzyV3: 'BitzyV3',
  STBTC: 'STBTC',
  Arch: 'Arch',
  PancakeSwapV2: 'PancakeSwapV2',
  PancakeSwapV3: 'PancakeSwapV3',
  UniswapV2: 'UniswapV2',
  UniswapV3: 'UniswapV3',
  OctoSwapV1: 'OctoSwapV1',
  OctoSwapV2: 'OctoSwapV2',
  PinotFinanceV2: 'PinotFinanceV2',
  PinotFinanceV3: 'PinotFinanceV3',
  PurpsV2: 'PurpsV2',
  DyorV2: 'DyorV2',
  SwyrlV3: 'SwyrlV3',
  MondayTradeV3: 'MondayTradeV3',
  LFJ: 'LFJ',
  BeanExchange: 'BeanExchange',
} as const

export type LiquidityProviderFlat =
  (typeof LiquidityProviderName)[keyof typeof LiquidityProviderName]

export type LiquidityProviders = Static<
  ReturnType<typeof tLiquidityProvidersSchema>
>

export type ChainLiquidityProviders<T extends ChainId = ChainId> =
  T extends keyof typeof LIQUIDITY_PROVIDERS_BY_CHAIN
    ? (typeof LIQUIDITY_PROVIDERS_BY_CHAIN)[T][keyof (typeof LIQUIDITY_PROVIDERS_BY_CHAIN)[T]]
    : never

const providers = <T extends readonly LiquidityProviderFlat[]>(...names: T) =>
  Object.fromEntries(names.map((n) => [n, n])) as {
    [K in T[number]]: K
  }

export const LIQUIDITY_PROVIDERS_BY_CHAIN = {
  [ChainId.BERACHAIN]: providers(
    LiquidityProviderName.KodiakV2,
    LiquidityProviderName.KodiakV3,
    LiquidityProviderName.Honeypot,
    LiquidityProviderName.NativeWrap,
    LiquidityProviderName.HoneySwap,
    LiquidityProviderName.Grizzly,
    LiquidityProviderName.Wasabee,
    LiquidityProviderName.Bulla,
    LiquidityProviderName.Izumi,
    LiquidityProviderName.Beradrome,
    LiquidityProviderName.Bex,
    LiquidityProviderName.Berps,
    LiquidityProviderName.Bend,
    LiquidityProviderName.Marginal,
    LiquidityProviderName.Memeswap,
    LiquidityProviderName.Twin,
    LiquidityProviderName.BurrBearMultiStable,
    LiquidityProviderName.BurrBearFX,
    LiquidityProviderName.BurrBearGeneralized,
    LiquidityProviderName.Webera,
    LiquidityProviderName.BeraswapWeighted,
    LiquidityProviderName.BeraswapComposableStable,
    LiquidityProviderName.KodiakPanda,
    LiquidityProviderName.HoldStation,
    LiquidityProviderName.OrigamiIBGTVault,
    LiquidityProviderName.PendleSy,
    LiquidityProviderName.PendlePtMarket,
    LiquidityProviderName.OpenStateIBGTVault,
    LiquidityProviderName.IBera,
    LiquidityProviderName.Obric,
    LiquidityProviderName.BrownFi,
    LiquidityProviderName.BrownFiV2,
    LiquidityProviderName.YBera,
    LiquidityProviderName.Nabla,
    LiquidityProviderName.WooFi,
    LiquidityProviderName.Curve,
    LiquidityProviderName.sWBera,
    LiquidityProviderName.Euler,
    LiquidityProviderName.Winnieswap,
    LiquidityProviderName.WBYUSD,
    LiquidityProviderName.Burve,
    LiquidityProviderName.pBERA,
    LiquidityProviderName.stpBERA,
    LiquidityProviderName.stLBGT,
    LiquidityProviderName.wiBGT,
  ),
  [ChainId.BERACHAIN_BEPOLIA]: providers(
    LiquidityProviderName.KodiakV2,
    LiquidityProviderName.KodiakV3,
    LiquidityProviderName.NativeWrap,
    LiquidityProviderName.Curve,
  ),
  [ChainId.HYPER_EVM]: providers(
    LiquidityProviderName.HyperSwapV2,
    LiquidityProviderName.HyperSwapV3,
    LiquidityProviderName.LaminarV2,
    LiquidityProviderName.LaminarV3,
    LiquidityProviderName.HybraV3,
    LiquidityProviderName.GLiquid,
    LiquidityProviderName.Hypercat,
    LiquidityProviderName.NativeWrap,
    LiquidityProviderName.ValantisKhype,
    LiquidityProviderName.ValantisSThype,
    LiquidityProviderName.KittenswapV3,
    LiquidityProviderName.KittenswapStable,
    LiquidityProviderName.KittenswapVolatile,
    LiquidityProviderName.KittenswapAlgebra,
    LiquidityProviderName.HybraV2Stable,
    LiquidityProviderName.HybraV2Volatile,
    LiquidityProviderName.ProjectXV3,
    LiquidityProviderName.CurveStableNG,
    LiquidityProviderName.RamsesV2Stable,
    LiquidityProviderName.RamsesV2Volatile,
    LiquidityProviderName.RamsesV3,
    LiquidityProviderName.BrownFiV2,
    LiquidityProviderName.CurveTwoCrypto,
    LiquidityProviderName.Khype,
    LiquidityProviderName.LHype,
    LiquidityProviderName.STHype,
    LiquidityProviderName.WooFi,
    LiquidityProviderName.HyperBeat,
    LiquidityProviderName.HyperBeatStable,
    LiquidityProviderName.HyperBrick,
    LiquidityProviderName.BalancerV3Stable,
    LiquidityProviderName.HyperExchange,
    LiquidityProviderName.HxFinance,
    LiquidityProviderName.PendleSy,
    LiquidityProviderName.PendlePtMarket,
    LiquidityProviderName.Blueberry,
    LiquidityProviderName.WrappedHyperWave,
    LiquidityProviderName.HyperWaveHLP,
    LiquidityProviderName.WrappedHLP,
    LiquidityProviderName.UpHeavalV3,
    LiquidityProviderName.UpHeavalV2,
    LiquidityProviderName.BalancerV3Weighted,
    LiquidityProviderName.UltrasolidV3,
    LiquidityProviderName.UltrasolidV2,
    LiquidityProviderName.Nabla,
    LiquidityProviderName.vkHYPE,
    LiquidityProviderName.HybraV4,
    LiquidityProviderName.NestV2Stable,
    LiquidityProviderName.NestV2Volatile,
    LiquidityProviderName.NestV3,
    LiquidityProviderName.LiquidCore,
  ),
  [ChainId.BOTANIX]: providers(
    LiquidityProviderName.NativeWrap,
    LiquidityProviderName.BitzyV3,
    LiquidityProviderName.STBTC,
    LiquidityProviderName.Arch,
  ),
  [ChainId.MONAD]: providers(
    LiquidityProviderName.NativeWrap,
    LiquidityProviderName.PancakeSwapV2,
    LiquidityProviderName.UniswapV2,
    LiquidityProviderName.OctoSwapV1,
    LiquidityProviderName.PinotFinanceV2,
    LiquidityProviderName.PancakeSwapV3,
    LiquidityProviderName.UniswapV3,
    LiquidityProviderName.PurpsV2,
    LiquidityProviderName.DyorV2,
    LiquidityProviderName.CurveTwoCrypto,
    LiquidityProviderName.CurveStableNG,
    LiquidityProviderName.SwyrlV3,
    LiquidityProviderName.OctoSwapV2,
    LiquidityProviderName.MondayTradeV3,
    LiquidityProviderName.PinotFinanceV3,
    LiquidityProviderName.LFJ,
    LiquidityProviderName.BeanExchange,
    LiquidityProviderName.BrownFiV2,
    LiquidityProviderName.Nabla,
  ),
} as const

export function tLiquidityProvidersSchema(chainId: ChainId) {
  switch (chainId) {
    case ChainId.BERACHAIN:
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    case ChainId.BERACHAIN_BEPOLIA:
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    case ChainId.HYPER_EVM:
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    case ChainId.BOTANIX:
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    case ChainId.MONAD:
      return t.Array(t.Enum(LIQUIDITY_PROVIDERS_BY_CHAIN[chainId]))
    default:
      throw chainId satisfies never
  }
}

export function tLiquidityProvidersAllSchema() {
  return t.Union([t.Array(t.Enum(LiquidityProviderName))])
}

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
