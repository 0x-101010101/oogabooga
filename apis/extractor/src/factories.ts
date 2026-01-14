import type {
  BrownFiFactory,
  BrownFiV2Factory,
  FactoryAlgebra,
  FactoryAlgebraDymamicFee,
  FactoryBalancerV2,
  FactoryBeradrome,
  FactoryBerp,
  FactoryBex,
  FactoryBoringVault,
  FactoryBurve,
  FactoryCurveStable,
  FactoryCurveV2,
  FactoryERC4626,
  FactoryHoneySwapV2,
  FactoryHyperBeat,
  FactoryHyperBrick,
  FactoryIBera,
  FactoryKHype,
  FactoryMarginal,
  FactoryNabla,
  FactoryObric,
  FactoryOpenState,
  FactoryOrigamiV2,
  FactoryPanda,
  FactoryPendle,
  FactoryStaticPool,
  FactoryV2,
  FactoryV3,
  FactoryValantisKHype,
  FactoryValantisSTHype,
  FactoryVelodrome,
  FactoryWeBera,
  FactoryWoofi,
  LiquidCoreFactory,
} from '@oogabooga/extractor'
import { LFJVersion } from '@oogabooga/extractor'
import type {
  FactoryBalancerV3,
  FactoryBalancerV3Weighted,
} from '@oogabooga/extractor/src/BalancerV3'
import type { FactoryBluebery } from '@oogabooga/extractor/src/Blueberry'
import type { FactoryLHype } from '@oogabooga/extractor/src/Lhype/types.ts'
import {
  ChainId,
  eWBERA4_ADDRESS,
  HB_USDT,
  HBHYPE_ADDRESS,
  HBUBTC_ADDRESS,
  HBUSDT_ADDRESS,
  HONEY,
  IBGT,
  K_HYPE,
  KHYPE_ADDRESS,
  LHYPE_ADDRESS,
  LIQUIDITY_PROVIDERS_BY_CHAIN,
  ORIBGT,
  OSBGT,
  PBERA_ADDRESS,
  routeGasEstimates,
  ST_HYPE_ADDRESS,
  STBTC_ADDRESS,
  STLBGT_ADDRESS,
  STPBERA_ADDRESS,
  SWBERA_ADDRESS,
  WBYUSD_ADDRESS,
  WHYPE_ADDRESS,
  WIBGT_ADDRESS,
  WNATIVE_ADDRESS,
  YBERA_ADDRESS,
} from '@oogabooga/graph'
import {
  BERACHAIN_SWAP_SUBGRAPH,
  BERACHAIN_SWAP_VAULT,
  BERADROME_FACTORY_ADDRESS,
  type BerachainSwapSupportedChainIds,
  type BeradromeChainId,
  BROWNFI_FACTORY_ADDRESS,
  BROWNFI_FACTORY_V2_ADDRESS,
  BROWNFI_ROUTER_ADDRESSES,
  BROWNFI_ROUTER_V2_ADDRESS,
  type BrownFiChainId,
  type BrownFiV2ChainId,
  BULLA_FACTORY_ADDRESS,
  BURR_BEAR_SUBGRAPH,
  BURR_BEAR_VAULT,
  type BullaSupportedChainId,
  type BurrBearSupportedChainIds,
  CURVE_STABLE_POOL_FACTORY_ADDRESS,
  CURVE_TWO_CRYPTO_POOL_FACTORY_ADDRESS,
  type CurveStableSupportedChainIds,
  type CurveV2SupportedChainIds,
  HOLD_STATION_FACTORY_ADDRESS,
  HONEYSWAP_V2_FACTORY_ADDRESS,
  type HoldStationSupportedChainId,
  type HoneySwapV2ChainId,
  HPERBRICK_FACTORY_ADDRESS,
  HPERBRICK_ROUTER_ADDRESS,
  HYBRICK_BIN_STEPS,
  HYPERBEAT_STABLE_DEPOSIT_VAULT_ADDRESS,
  HYPERBEAT_STABLE_REDEMPTION_VAULT_ADDRESS,
  HYPERBRICK_BIN_THRESHOLD,
  HYRBRICK_PAIR_IMPLEMENTATION_ADDRESS,
  IBERA_CONVERT_ADDRESS,
  type IBeraSupportedChainId,
  KHYPE_STAKING_MANAGER_ADDRESS,
  KHYPE_VALIDATOR_MANAGER_ADDRESS,
  KODIAK_V2_FACTORY_ADDRESS,
  KODIAK_V2_INIT_CODE_HASH,
  KODIAK_V3_FACTORY_ADDRESS,
  type KodiakV2ChainId,
  type KodiakV3ChainId,
  LHYPE_ACCOUNTANT_ADDRESS,
  LHYPE_DEPOSITOR_ADDRESS,
  LHYPE_TELLER_ADDRESS,
  LIQUID_CORE_POOL_WHITELIST,
  type LiquidCoreChainId,
  MARGINAL_FACTORY_ADDRESS,
  MARGINAL_SUBGRAPH_URL,
  type MarginalSupportedChainId,
  NABLA_PORTAL_ADDRESS,
  type NablaSupportedChainIds,
  OB_EXECUTOR_ADDRESS,
  OB_READER_ADDRESS,
  OBRIC_REGISTRY_ADDRESS,
  type ObricSupportedChainId,
  OPENSTATE_PSM_ADDRESS,
  PANDA_FACTORY_ADDRESS,
  type PandaSupportedChainId,
  PENDLE_MARKET_FACTORY_ADDRESS,
  PENDLE_ROUTER_STATIC_ADDRESS,
  type PendleSupportedChaindIds,
  PYTH_ORACLE_ENDPOINT,
  PYTH_RETRY_INTERVAL,
  VALANTIS_STEX_SOVERIGN_POOL_ADDRESS,
  VALANTIS_SWAP_FEE_MODULE_ADDRESS,
  VALANTIS_WITHDRAWAL_MODULE_ADDRESS,
  WASABEE_FACTORY_ADDRESS,
  type WasabeeChainId,
  WEBERA_VAULTS,
  type WeberaSupportedChainId,
  WOOFI_FEE_API_ENDPOINT,
  WOOFI_FEE_RECEIVER,
  WOOFI_POOL_ADDRESS,
  WOOFI_QUOTE_TOKEN_ADDRESS,
  WOOFI_ROUTER_ADDRESS,
  type WoofiChainId,
} from '@oogabooga/graph/config'
import { ERC4626SupportedDirection } from '@oogabooga/graph/tines'
import { type Address, zeroAddress } from 'viem'

// Kodiak V2
export function kodiakV2Factory(chainId: KodiakV2ChainId): FactoryV2 {
  return {
    address: KODIAK_V2_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].KodiakV2,
    fee: 0.003,
    initCodeHash: KODIAK_V2_INIT_CODE_HASH[chainId],
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  } as const
}

export function brownFiFactory(chainId: BrownFiChainId): BrownFiFactory {
  return {
    address: BROWNFI_FACTORY_ADDRESS[chainId],
    router: BROWNFI_ROUTER_ADDRESSES[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BrownFi,
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
  } as const
}

export function brownFiV2Factory(chainId: BrownFiV2ChainId): BrownFiV2Factory {
  return {
    router: BROWNFI_ROUTER_V2_ADDRESS[chainId],
    address: BROWNFI_FACTORY_V2_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BrownFiV2,
    priceUpdateInterval: 1_000,
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    brownFiV2BaseEndpoint: 'https://bf-v2-api.brownfi.io',
    blacklistPools: [
      '0xd932c344e21ef6c3a94971bf4d4cc71304e2a66c',
      '0x46ebd96e4a09b97aeff54c123b9c34433682a238',
      '0xf943af974cb195107c915a0594dc69bfddd5c712',
      '0x85061aa68f32b9176784dbd57a2a3d17e6f88ac9',
    ],
  } as const
}

export function liquidCoreFactory(
  chainId: LiquidCoreChainId,
): LiquidCoreFactory {
  return {
    poolWhitelist: LIQUID_CORE_POOL_WHITELIST[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].LiquidCore,
    quoteUpdateInterval: 3_000, // Update quotes every 3 seconds
    liquidCoreBaseEndpoint: 'https://api.liqd.ag/liquidcore',
  } as const
}

export function twinFactory(): FactoryV2 {
  return {
    address: '0xAE9EF0347D04D177B9b91094499ED4734FAc0689',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Twin,
    fee: 0.003,
    initCodeHash:
      '0x1f09fd61e717b5f01cb9f12384a5e918e80bfab0215e2a381a4c6dd15e008b5d',
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  } as const
}

export function kodiakV3Factory(chainId: KodiakV3ChainId): FactoryV3 {
  return {
    address: KODIAK_V3_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].KodiakV3,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

export function holdStationFactory(
  chainId: HoldStationSupportedChainId,
): FactoryV3 {
  return {
    address: HOLD_STATION_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].HoldStation,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

/**
 * Algebra v1.2
 */
export function wasabeeFactory(
  chainId: WasabeeChainId,
): FactoryAlgebraDymamicFee {
  return {
    address: WASABEE_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].Wasabee,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

/**
 * Algebra v1.0
 */
export function bullaFactory(chainId: BullaSupportedChainId): FactoryAlgebra {
  return {
    address: BULLA_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].Bulla,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

export function factoryBeradrome(chainId: BeradromeChainId): FactoryBeradrome {
  return {
    address: BERADROME_FACTORY_ADDRESS[chainId],
  }
}

export function factoryBex(): FactoryBex {
  return {
    beraCrocMultiSwap: '0x21e2C0AFd058A89FCf7caf3aEA3cB84Ae977B73D',
    crocSwapDex: '0xAB827b1Cc3535A9e549EE387A6E9C3F02F481B49',
    crocQuery: '0x8685CE9Db06D40CBa73e3d09e6868FE476B5dC89',
    subgraphUrl:
      'https://api.goldsky.com/api/public/project_clq1h5ct0g4a201x18tfte5iv/subgraphs/bex-subgraph/v1/gn',
  }
}

export function factoryBerp(): FactoryBerp {
  return {
    vaultToken: '0x1306D3c36eC7E38dd2c128fBe3097C2C2449af64',
    assetToken: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
  }
}

export function factoryHoneySwapV2(
  chainId: HoneySwapV2ChainId,
): FactoryHoneySwapV2 {
  return {
    honey: HONEY[chainId].address,
    honeyFactory: HONEYSWAP_V2_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].HoneySwap,
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
  }
}

export function factoryMarginal(
  chainId: MarginalSupportedChainId,
): FactoryMarginal {
  return {
    subgraphUrl: MARGINAL_SUBGRAPH_URL[chainId],
    factory: MARGINAL_FACTORY_ADDRESS[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].Marginal,
  }
}

export function factoryBexV2Weighted(
  chainId: BerachainSwapSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BERACHAIN_SWAP_SUBGRAPH[chainId],
    vault: BERACHAIN_SWAP_VAULT[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BeraswapWeighted,
  }
}

export function factoryBexV2ComposableStable(
  chainId: BerachainSwapSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BERACHAIN_SWAP_SUBGRAPH[chainId],
    vault: BERACHAIN_SWAP_VAULT[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BeraswapComposableStable,
  }
}

export function factoryBurrBearMultiStable(
  chainId: BurrBearSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BURR_BEAR_SUBGRAPH[chainId],
    vault: BURR_BEAR_VAULT[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BurrBearMultiStable,
  }
}

export function factoryBurrBearGeneralized(
  chainId: BurrBearSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BURR_BEAR_SUBGRAPH[chainId],
    vault: BURR_BEAR_VAULT[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BurrBearGeneralized,
  }
}

export function factoryBurrBearFx(
  chainId: BurrBearSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BURR_BEAR_SUBGRAPH[chainId],
    vault: BURR_BEAR_VAULT[chainId],
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].BurrBearFX,
  }
}

export function factoryWeBera(chainId: WeberaSupportedChainId): FactoryWeBera {
  return {
    vaults: WEBERA_VAULTS[chainId],
  }
}

export function factoryPanda(chainId: PandaSupportedChainId): FactoryPanda {
  return {
    factory: PANDA_FACTORY_ADDRESS[chainId],
    subgraphUrl:
      'https://api.goldsky.com/api/public/project_clpx84oel0al201r78jsl0r3i/subgraphs/kodiak-panda-berachain-mainnet/latest/gn',
  }
}

export function factoryOrigamiV2(): FactoryOrigamiV2 {
  return {
    vault: ORIBGT[ChainId.BERACHAIN].address,
    asset: IBGT[ChainId.BERACHAIN].address,
  }
}

export function factoryPendle(
  chainId: PendleSupportedChaindIds,
): FactoryPendle {
  return {
    pendleActiveMarketUrl: `https://api-v2.pendle.finance/core/v1/${chainId}/markets/active`,
    routerStatic: PENDLE_ROUTER_STATIC_ADDRESS[chainId],
    marketFactory: PENDLE_MARKET_FACTORY_ADDRESS[chainId],
    updateInterval: 30_000,
  }
}

export function factoryOpenState(): FactoryOpenState {
  return {
    extractor: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN],
    psm: OPENSTATE_PSM_ADDRESS[ChainId.BERACHAIN],
    vault: ORIBGT[ChainId.BERACHAIN].address,
    osbgt: OSBGT[ChainId.BERACHAIN],
    asset: IBGT[ChainId.BERACHAIN].address,
  }
}

export function factoryIBera(chainId: IBeraSupportedChainId): FactoryIBera {
  return {
    IBERA: IBERA_CONVERT_ADDRESS[chainId],
    receivor: '0xf6a4A6aCECd5311327AE3866624486b6179fEF97',
    updateInterval: 45 * 1_000, // 45 seconds
  }
}

export function factoryObric(chainId: ObricSupportedChainId): FactoryObric {
  return {
    registry: OBRIC_REGISTRY_ADDRESS[chainId],
  }
}

export function factoryStaticPoolsBeraChain(): FactoryStaticPool {
  return {
    poolMetadata: [
      {
        type: 'YBERA',
        WBERA: WNATIVE_ADDRESS[ChainId.BERACHAIN],
        YBERA: YBERA_ADDRESS[ChainId.BERACHAIN],
      },
      {
        type: 'PBERA',
        WBERA: WNATIVE_ADDRESS[ChainId.BERACHAIN],
        PBERA: PBERA_ADDRESS[ChainId.BERACHAIN],
        stacker: '0x4b1d14c4fEA305c4144b51ee64141567A0F0B00B',
      },
    ],
  }
}

export function factoryStaticPoolsHyperEvm(): FactoryStaticPool {
  return {
    poolMetadata: [
      {
        type: 'STHYPE',
        WHYPE: WNATIVE_ADDRESS[ChainId.HYPER_EVM],
        STHYPE: ST_HYPE_ADDRESS[ChainId.HYPER_EVM],
        stakingManager: '0xB96f07367e69e86d6e9C3F29215885104813eeAE',
      },
    ],
  }
}

export function factoryNabla(chainId: NablaSupportedChainIds): FactoryNabla {
  return {
    portal: NABLA_PORTAL_ADDRESS[chainId],
    pricesPollingInterval: 5_000,
    liquidityProvider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].Nabla,
    swapGasCost:
      chainId === ChainId.MONAD
        ? routeGasEstimates.NABLA_SELL_MONAD
        : routeGasEstimates.NABLA_SELL,
  }
}

export function factoryHybraV3(): FactoryV3 {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HybraV3,
    address: '0x2dC0Ec0F0db8bAF250eCccF268D7dFbF59346E5E' satisfies Address,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryHyperSwapV2(): FactoryV2 {
  return {
    address: '0x724412C00059bf7d6ee7d4a1d0D5cd4de3ea1C48',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperSwapV2,
    fee: 0.003,
    initCodeHash:
      '0xc83d9df19c8c8a0a1229bd3122cbb86fd8ff56f79cc6781c15999d39425466e9',
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryLaminarV2(): FactoryV2 {
  return {
    address: '0x8f45c2143a875de1e31b1c3f523b4c6529e11615',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LaminarV2,
    fee: 0.003,
    initCodeHash:
      '0xbdd90b67daecac120b3b831801afaa16a451740b3f12d29c57685e9357d87f3a',
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryHyperSwapV3(): FactoryV3 {
  return {
    address: '0xB1c0fa0B789320044A6F623cFe5eBda9562602E3',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperSwapV3,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryLaminarV3(): FactoryV3 {
  return {
    address: '0x40059a6f242c3de0e639693973004921b04d96ad',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].LaminarV3,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

/**
 * Algebra v1.2.1
 */
export function factoryGliquid(): FactoryAlgebraDymamicFee {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].GLiquid,
    // v1.2.1
    address: '0x10253594A832f967994b44f33411940533302ACb' satisfies Address,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryNestV3(): FactoryAlgebra {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].NestV3,
    address: '0xF77Bd082c627aA54591cF2f2EaA811fd1AB3b1F3' satisfies Address,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryKittenSwap(): FactoryVelodrome {
  return {
    address: '0xDa12F450580A4cc485C3b501BAB7b0B3cbc3B31B',
    initCodeHash:
      '0xbdd90b67daecac120b3b831801afaa16a451740b3f12d29c57685e9357d87f3a',
    stableLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].KittenswapStable,
    volatileLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].KittenswapVolatile,
    feeType: 'getFee',
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryHybraV2(): FactoryVelodrome {
  return {
    address: '0x9c7397c9C5ecC400992843408D3A283fE9108009',
    initCodeHash:
      '0xacf91715fc9ebfdee3c71c19f6f435248634be0b8adc0034420455b302d8dde9',
    stableLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HybraV2Stable,
    volatileLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HybraV2Volatile,
    feeType: 'global',
    buyGasCost: routeGasEstimates.HYBRA_V2_STABLE_BUY,
    sellGasCost: routeGasEstimates.HYBRA_V2_STABLE_SELL,
  }
}

export function factoryRamsesV2(): FactoryVelodrome {
  return {
    address: '0x83341F891f898cb5E0cacC8a70501BBa83d9CecF',
    initCodeHash:
      '0x5546cce10bd67c7681ecf6470a8cc44719f7e6a350329bafcd77d2854491f6c2',
    stableLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].RamsesV2Stable,
    volatileLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].RamsesV2Volatile,
    feeType: 'pairFee',
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryNestV2(): FactoryVelodrome {
  return {
    address: '0x889Fd0aDA8453C7619cD7f11E9029a1f0848Fdf5',
    initCodeHash:
      '0x797b801d573e13f3ff86ca3e9d284bcbba8422ce41ab59c9cb64c8236789bc83',
    stableLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].NestV2Stable,
    volatileLiquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].NestV2Volatile,
    feeType: 'getFee',
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

/**
 * Algebra v1.0
 */
export function factoryHypercat(): FactoryAlgebra {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].Hypercat,
    address: '0x1d9DcF8238daf2E078FF639a5Ded6b518BF3E585',
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryKittenSwapV3(): FactoryV3 {
  return {
    address: '0x2E08F5Ff603E4343864B14599CAeDb19918BDCaF',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].KittenswapV3,
    useTickSpacingAsKey: true,
    useAlternativeSlot0Abi: true,
    tickLens: OB_READER_ADDRESS[ChainId.HYPER_EVM],
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryHybraV4(): FactoryV3 {
  return {
    address: '0x32b9dA73215255d50D84FeB51540B75acC1324c2',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HybraV4,
    useTickSpacingAsKey: true,
    useAlternativeSlot0Abi: true,
    // TODO: remove
    tickLens: OB_READER_ADDRESS[ChainId.HYPER_EVM],
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

/**
 * Algebra v1.2.2
 */
export function factoryKittenSwapAlgebra(): FactoryAlgebraDymamicFee {
  return {
    address: '0x5f95E92c338e6453111Fc55ee66D4AafccE661A7',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].KittenswapAlgebra,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryProjectXV3(): FactoryV3 {
  return {
    address: '0xFf7B3e8C00e57ea31477c32A5B52a58Eea47b072',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].ProjectXV3,
    // Uses default univ3
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryRamsesV3(): FactoryV3 {
  return {
    address: '0xA87c8308722237F6442Ef4762B7287afB84fB191',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].RamsesV3,
    useTickSpacingAsKey: true,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryWinnieswap(): FactoryV3 {
  return {
    address: '0x76fD9D07d5e4D889CAbED96884F15f7ebdcd6B63',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Winnieswap,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryValantisStHype(): FactoryValantisSTHype {
  return {
    liquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].ValantisSThype,
    sovereignPool: VALANTIS_STEX_SOVERIGN_POOL_ADDRESS[ChainId.HYPER_EVM],
    withdrawalModule: VALANTIS_WITHDRAWAL_MODULE_ADDRESS[ChainId.HYPER_EVM],
    feeModule: VALANTIS_SWAP_FEE_MODULE_ADDRESS[ChainId.HYPER_EVM],
    supplyUpdateInterval: 30000,
  }
}

export function factoryValantisKHype(): FactoryValantisKHype {
  return {
    liquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].ValantisKhype,
    sovereignPool: '0x88B214eC94276B825E641820D5C97a9042F9Dd60',
    withdrawalModule: '0xd939975c3b24f5Cc8F5cd794204378a5A34e55aa',
    feeModule: '0x14EFe613b8a1fce7142286D0bC70723519bc4485',
    stexAlm: '0xbf747D2959F03332dbd25249dB6f00F62c6Cb526',
    stakingAccountant: KHYPE_STAKING_MANAGER_ADDRESS[ChainId.HYPER_EVM],
    validatorManager: KHYPE_VALIDATOR_MANAGER_ADDRESS[ChainId.HYPER_EVM],
    vaultAsset: KHYPE_ADDRESS[ChainId.HYPER_EVM],
    supplyUpdateInterval: 30000,
  }
}

export function factoryCurveStable(
  chainId: CurveStableSupportedChainIds,
): FactoryCurveStable {
  return {
    stablePoolFactory: CURVE_STABLE_POOL_FACTORY_ADDRESS[chainId],
    ratesPollingInterval: 5_000,
    balancePollingInterval: 5_000,
    liquidityProvider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].CurveStableNG,
    buyGasCost:
      chainId === ChainId.MONAD
        ? routeGasEstimates.CURVE_SWAP_MONAD
        : routeGasEstimates.CURVE_SWAP,
    sellGasCost:
      chainId === ChainId.MONAD
        ? routeGasEstimates.CURVE_SWAP_MONAD
        : routeGasEstimates.CURVE_SWAP,
  }
}

export function factoryWoofi(chainId: WoofiChainId): FactoryWoofi {
  return {
    quoteToken: WOOFI_QUOTE_TOKEN_ADDRESS[chainId],
    router: WOOFI_ROUTER_ADDRESS[chainId],
    pool: WOOFI_POOL_ADDRESS[chainId],
    woofiApiEndpoint: WOOFI_FEE_API_ENDPOINT[chainId],
    woofiAcceptableStaleness: 3000,
    woofiPollingInterval: 500,
    feeReceiver: WOOFI_FEE_RECEIVER[chainId],
  }
}

export function factoryCurveV2(
  chainId: CurveV2SupportedChainIds,
): FactoryCurveV2 {
  return {
    twoCryptoPoolFactory: CURVE_TWO_CRYPTO_POOL_FACTORY_ADDRESS[chainId],
    liquidityProvider: LIQUIDITY_PROVIDERS_BY_CHAIN[chainId].CurveTwoCrypto,
    buyGasCost:
      chainId === ChainId.MONAD
        ? routeGasEstimates.CURVE_V2_SWAP_MONAD
        : routeGasEstimates.CURVE_V2_SWAP,
    sellGasCost:
      chainId === ChainId.MONAD
        ? routeGasEstimates.CURVE_V2_SWAP_MONAD
        : routeGasEstimates.CURVE_V2_SWAP,
  }
}

export function factoryDyorV2(): FactoryV2 {
  return {
    address: '0xA9F2c3E18E22F19E6c2ceF49A88c79bcE5b482Ac',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].DyorV2,
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryERC4626(
  chainId:
    | typeof ChainId.BERACHAIN
    | typeof ChainId.HYPER_EVM
    | typeof ChainId.BOTANIX,
): FactoryERC4626 {
  const factories = {
    [ChainId.BERACHAIN]: {
      vaults: [
        {
          address: SWBERA_ADDRESS[ChainId.BERACHAIN],
          supportedDirection: ERC4626SupportedDirection.DEPOSIT,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].sWBera,
          swapGasCostBuy: routeGasEstimates.SWBERA_DEPOSIT,
          // Not used
          swapGasCostSell: 0,
        },
        {
          address: STPBERA_ADDRESS[ChainId.BERACHAIN],
          supportedDirection: ERC4626SupportedDirection.DEPOSIT,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].stpBERA,
          swapGasCostBuy: routeGasEstimates.STPBERA_DEPOSIT,
          // Not used
          swapGasCostSell: 0,
        },
        {
          address: STLBGT_ADDRESS[ChainId.BERACHAIN],
          supportedDirection: ERC4626SupportedDirection.DEPOSIT,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].stLBGT,
          swapGasCostBuy: routeGasEstimates.STPBERA_DEPOSIT,
          // Not used
          swapGasCostSell: 0,
        },
        {
          address: eWBERA4_ADDRESS[ChainId.BERACHAIN],
          supportedDirection: ERC4626SupportedDirection.DEPOSIT,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].Euler,
          swapGasCostBuy: routeGasEstimates.eWBERA4_DEPOSIT,
          swapGasCostSell: routeGasEstimates.eWBERA4_REDEEM,
        },
        {
          address: WBYUSD_ADDRESS[ChainId.BERACHAIN],
          supportedDirection: ERC4626SupportedDirection.BOTH,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].WBYUSD,
          swapGasCostBuy: routeGasEstimates.wBYUSD_DEPOSIT,
          swapGasCostSell: routeGasEstimates.wBYUSD_REDEEM,
        },
        {
          address: WIBGT_ADDRESS[ChainId.BERACHAIN],
          supportedDirection: ERC4626SupportedDirection.BOTH,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BERACHAIN].wiBGT,
          swapGasCostBuy: routeGasEstimates.WIBGT_DEPOSIT,
          swapGasCostSell: routeGasEstimates.WIBGT_WITHDRAW,
        },
      ].filter((vault) => vault !== undefined),
    },
    [ChainId.HYPER_EVM]: {
      vaults: [
        {
          address: HBHYPE_ADDRESS[ChainId.HYPER_EVM],
          supportedDirection: ERC4626SupportedDirection.DEPOSIT,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBeat,
          swapGasCostBuy: routeGasEstimates.HYPERBEAT_HBHYPE_BUY,
          // Not used
          swapGasCostSell: routeGasEstimates.HYPERBEAT_HBHYPE_SELL,
        },
        {
          address: HBUBTC_ADDRESS[ChainId.HYPER_EVM],
          supportedDirection: ERC4626SupportedDirection.DEPOSIT,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBeat,
          swapGasCostBuy: routeGasEstimates.HYPERBEAT_HBBTC_BUY,
          // Not used
          swapGasCostSell: routeGasEstimates.HYPERBEAT_HBBTC_SELL,
        },
      ],
    },
    [ChainId.BOTANIX]: {
      vaults: [
        {
          address: STBTC_ADDRESS[ChainId.BOTANIX],
          supportedDirection: ERC4626SupportedDirection.BOTH,
          liquidityProvider:
            LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BOTANIX].STBTC,
          swapGasCostBuy: routeGasEstimates.STBTC_DEPOSIT,
          swapGasCostSell: routeGasEstimates.STBTC_REDEEM,
        },
      ],
    },
  }
  return factories[chainId]
}

export function factoryKHype(): FactoryKHype {
  return {
    stakingManager: KHYPE_STAKING_MANAGER_ADDRESS[ChainId.HYPER_EVM],
    validatorManager: KHYPE_VALIDATOR_MANAGER_ADDRESS[ChainId.HYPER_EVM],
    khype: K_HYPE[ChainId.HYPER_EVM].address,
    whype: WNATIVE_ADDRESS[ChainId.HYPER_EVM],
    supplyUpdateInterval: 30000,
  }
}

export function factoryLHype(): FactoryLHype {
  return {
    accountant: LHYPE_ACCOUNTANT_ADDRESS,
    depositor: LHYPE_DEPOSITOR_ADDRESS,
    teller: LHYPE_TELLER_ADDRESS,
    WHYPE: WHYPE_ADDRESS[ChainId.HYPER_EVM],
    KHYPE: KHYPE_ADDRESS[ChainId.HYPER_EVM],
    LHYPE: LHYPE_ADDRESS[ChainId.HYPER_EVM],
  }
}

export function factoryHyperBeatStable(): FactoryHyperBeat {
  return {
    depositVault: HYPERBEAT_STABLE_DEPOSIT_VAULT_ADDRESS[ChainId.HYPER_EVM],
    redemptionVault:
      HYPERBEAT_STABLE_REDEMPTION_VAULT_ADDRESS[ChainId.HYPER_EVM],
    hbUSDT: HB_USDT[ChainId.HYPER_EVM].address,
    mToken: HBUSDT_ADDRESS[ChainId.HYPER_EVM],
    mTokenDataFeed: '0x2812076947e07FF85734afEa2c438BA6dcEb2083',
    priceUpdateInterval: 10_000,
  }
}

export function factoryHyperBrick(): FactoryHyperBrick {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperBrick,
    factory: HPERBRICK_FACTORY_ADDRESS[ChainId.HYPER_EVM],
    router: HPERBRICK_ROUTER_ADDRESS[ChainId.HYPER_EVM],
    pairImplementation: HYRBRICK_PAIR_IMPLEMENTATION_ADDRESS[ChainId.HYPER_EVM],
    binSteps: HYBRICK_BIN_STEPS,
    defaultBinThreshold: HYPERBRICK_BIN_THRESHOLD,
    buyGasCost: routeGasEstimates.HYPERBRICK_BUY,
    sellGasCost: routeGasEstimates.HYPERBRICK_SELL,
    version: LFJVersion.V2_2,
  }
}

export function factoryBalancerV3Stable(): FactoryBalancerV3 {
  return {
    aggregatorRouter: '0x043A2daD730d585C44FB79D2614F295D2d625412',
    vault: '0xbA1333333333a1BA1108E8412f11850A5C319bA9',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].BalancerV3Stable,
    subgraphUrl: 'https://api-v3.balancer.fi/',
    ratesPollingInterval: 5_000,
    surgeHookAddress: '0x5DbAd78818D4c8958EfF2d5b95b28385A22113Cd',
    allowedPools: [
      '0x8207c7541ce31b38dbd46890f2a832cf1ef7c512',
      '0x2cec78ae807f7d64280e74032b259d3460c99c61',
      '0x3e914881614438eea85cf0e67c3624ba039b37b3',
      '0x1c9854020388ea51b3f0a4e86695596362073bbd',
      '0xba0163e18b8b6236d5046841e698f2f2d89bd4bd',
      '0x768e4f8219095d714bc7dcfd60a5ece67d32faf9',
    ],
  }
}

export function factoryBalancerV3Weighted(): FactoryBalancerV3Weighted {
  return {
    aggregatorRouter: '0x043A2daD730d585C44FB79D2614F295D2d625412',
    vault: '0xbA1333333333a1BA1108E8412f11850A5C319bA9',
    provider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].BalancerV3Weighted,
    subgraphUrl: 'https://api-v3.balancer.fi/',
  }
}

/**
 * Algebra v1.2.2
 */
export function factoryHxFinance(): FactoryAlgebraDymamicFee {
  return {
    address: '0x41ba59415eC75AC4242dd157F2a7A282F1e75652',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HxFinance,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

export function factoryBurve(): FactoryBurve {
  return {
    poolMetadataEndpoint: `https://www.burve.fi/api/contracts`,
    meadAddress: '0xEDB5180661F56077292C92Ab40B1AC57A279a396',
    dolomiteMarginAddress: '0x003ca23fd5f0ca87d01f6ec6cd14a8ae60c2b97d',
  }
}

export function factoryBlueberry(): FactoryBluebery {
  return {
    router: '0x647a4D7F1F20Cf237C27b39fB6924f5a7691BB4b',
    sharesToken: '0x4bB19336C973506B9405Db586b7AEE302a7CbCFc',
    depositAssets: [
      '0xb50A96253aBDF803D85efcDce07Ad8becBc52BD5',
      '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb',
      '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34',
    ],
    priceUpdateInterval: 10_000,
  }
}

export function factoryUpHeavalV3(): FactoryV3 {
  return {
    address: '0x2566163ea012c9e67c1c7080e0a073f20b548030',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].UpHeavalV3,
    tickLens: '0xe936e56090e491e94C299159e6EF947bF8A99d96',
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryUpHeavalV2(): FactoryV2 {
  return {
    address: '0x98e19A533FadB2C9853983772E4e7aa09a1478e0',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].UpHeavalV2,
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryUltrasoundV3(): FactoryV3 {
  return {
    address: '0xD883a0B7889475d362CEA8fDf588266a3da554A1',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].UltrasolidV3,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  }
}

export function factoryUltrasoundV2(): FactoryV2 {
  return {
    address: '0x2658665492d0394E86d50d55050453127A28C09b',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].UltrasolidV2,
    buyGasCost: routeGasEstimates.UNIV2_BUY,
    sellGasCost: routeGasEstimates.UNIV2_SELL,
  }
}

export function factoryHyperWave(): FactoryBoringVault {
  return {
    teller: '0x70cb1a1888aFee738344Dd879d818E1f369b3Dd5',
    sharesToken: '0x4DE03cA1F02591B717495cfA19913aD56a2f5858', // hwHYPE
    decimals: 18, // hwHYPE has 18 decimals
    accountant: '0xCf9be8BF79ad26fdD7aA73f3dd5bA73eCDee2a32',
    depositAsset: ['0x5555555555555555555555555555555555555555'],
    depositGasEstimate: routeGasEstimates.HYPERWAVE_DEPOSIT,
    liquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].WrappedHyperWave,
  }
}

export function factoryHyperWaveHLP(): FactoryBoringVault {
  return {
    // hwHLP vault
    teller: '0xfEFF6652e393Df46f88CDAcF5cd05DBbb227214e',
    sharesToken: '0x9FD7466f987Fd4C45a5BBDe22ED8aba5BC8D72d1', // hwHLP
    decimals: 6, // hwHLP has 6 decimals
    accountant: '0x78E3Ac5Bf48dcAF1835e7F9861542c0D43D0B03E',
    depositAsset: [
      '0xb50A96253aBDF803D85efcDce07Ad8becBc52BD5', // USDHL
      '0x5d3a1Ff2b6BAb83b63cd9AD0787074081a52ef34', // USDe
      '0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb', // USDT
    ],
    depositGasEstimate: routeGasEstimates.HYPERWAVE_HLP_DEPOSIT,
    liquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].HyperWaveHLP,
  }
}

export function factoryWHLP(): FactoryBoringVault {
  return {
    accountant: '0x470bd109A24f608590d85fc1f5a4B6e625E8bDfF',
    decimals: 6,
    teller: '0x9781E42b4f3cB55Ba837F9579D17970d9efccB34',
    sharesToken: '0x1359b05241cA5076c9F59605214f4F84114c0dE8',
    depositAsset: ['0xB8CE59FC3717ada4C02eaDF9682A9e934F625ebb'], //USDT0
    depositGasEstimate: routeGasEstimates.WHLP_DEPOSIT,
    depositorContract: '0x340C9f6159ABc2bdfCC0E2b9Fe91D739006b41c1',
    liquidityProvider:
      LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].WrappedHLP,
  }
}

export function factoryVKHype(): FactoryBoringVault {
  return {
    accountant: '0x74392Fa56405081d5C7D93882856c245387Cece2',
    decimals: 18,
    teller: '0x29C0C36eD3788F1549b6a1fd78F40c51F0f73158',
    sharesToken: '0x9BA2EDc44E0A4632EB4723E81d4142353e1bB160', //vkHype
    depositAsset: [
      WHYPE_ADDRESS[ChainId.HYPER_EVM], // WHYPE
      '0xfD739d4e423301CE9385c1fb8850539D657C296D', // khype
    ],
    depositGasEstimate: routeGasEstimates.VKHYPE_DEPOSIT,
    liquidityProvider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.HYPER_EVM].vkHYPE,
  }
}

/**
 * Algebra v1.2.2
 */
export function factoryArch(): FactoryAlgebraDymamicFee {
  return {
    address: '0x57Fd247Ce7922067710452923806F52F4b1c2D34',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BOTANIX].Arch,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

export function factoryBitzyV3(): FactoryV3 {
  return {
    address: '0xa8C00286d8d37131c1d033dEeE2F754148932800',
    // Not needed anymore
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.BOTANIX].BitzyV3,
    buyGasCost: routeGasEstimates.UNIV3_BUY,
    sellGasCost: routeGasEstimates.UNIV3_SELL,
  } as const
}

export function factoryPancakeV2(): FactoryV2 {
  return {
    address: '0x02a84c1b3BBD7401a5f7fa98a384EBC70bB5749E',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].PancakeSwapV2,
    // TODO: verify gas
    buyGasCost: routeGasEstimates.UNIV2_MONAD,
    sellGasCost: routeGasEstimates.UNIV2_MONAD,
  }
}

export function factoryUniswapV2(): FactoryV2 {
  return {
    address: '0x182a927119d56008d921126764bf884221b10f59',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].UniswapV2,
    // TODO: verify gas
    buyGasCost: routeGasEstimates.UNIV2_MONAD,
    sellGasCost: routeGasEstimates.UNIV2_MONAD,
  }
}

export function factoryOctoswapV1(): FactoryV2 {
  return {
    address: '0xCe104732685B9D7b2F07A09d828F6b19786cdA32',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].OctoSwapV1,
    buyGasCost: routeGasEstimates.UNIV2_MONAD,
    sellGasCost: routeGasEstimates.UNIV2_MONAD,
  }
}

export function factoryPurpsV2(): FactoryV2 {
  return {
    address: '0xAfE4d3eB898591ACe6285176b26f0F5BEb894447',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].PurpsV2,
    // TODO: verify gas
    buyGasCost: routeGasEstimates.UNIV2_MONAD,
    sellGasCost: routeGasEstimates.UNIV2_MONAD,
  }
}

export function factoryPinotFinanceV2(): FactoryV2 {
  return {
    address: '0x6B7dD9D985BB9Cc42D01E6D9d1E6Ea3c082E61C4',
    fee: 0.003,
    initCodeHash: '0x',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].PinotFinanceV2,
    buyGasCost: routeGasEstimates.UNIV2_MONAD,
    sellGasCost: routeGasEstimates.UNIV2_MONAD,
    settableFee: true,
  }
}

export function factoryPancakeV3(): FactoryV3 {
  return {
    address: '0x0BFbCF9fa4f9C56B0F40a671Ad40E0805A091865',
    // Uses default fee/tick spacing
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].PancakeSwapV3,
    buyGasCost: routeGasEstimates.UNIV3_MONAD,
    sellGasCost: routeGasEstimates.UNIV3_MONAD,
    stepGasCost: routeGasEstimates.UNIV3_STEP_MONAD,
  } as const
}

export function factoryUniswapV3(): FactoryV3 {
  return {
    address: '0x204faca1764b154221e35c0d20abb3c525710498',
    // Uses default fee/tick spacing
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].UniswapV3,
    buyGasCost: routeGasEstimates.UNIV3_MONAD,
    sellGasCost: routeGasEstimates.UNIV3_MONAD,
    stepGasCost: routeGasEstimates.UNIV3_STEP_MONAD,
  } as const
}

export function factoryOctoSwapV2(): FactoryV3 {
  return {
    address: '0x30Db57A29ACf3641dfc3885AF2e5f1F5A408D9CB',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].OctoSwapV2,
    buyGasCost: routeGasEstimates.UNIV3_MONAD,
    sellGasCost: routeGasEstimates.UNIV3_MONAD,
    useTickSpacingAsKey: true,
    stepGasCost: routeGasEstimates.UNIV3_STEP_MONAD,
  } as const
}

export function factorySwyrlV3(): FactoryV3 {
  return {
    address: '0x02a898F85a6984213Ac6d2577ff3406394172abf',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].SwyrlV3,
    buyGasCost: routeGasEstimates.UNIV3_MONAD,
    sellGasCost: routeGasEstimates.UNIV3_MONAD,
    useTickSpacingAsKey: true,
    stepGasCost: routeGasEstimates.UNIV3_STEP_MONAD,
  } as const
}

export function factoryMondayTradeV3(): FactoryV3 {
  return {
    address: '0xC1e98D0A2a58fB8aBd10ccc30a58efff4080Aa21',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].MondayTradeV3,
    buyGasCost: routeGasEstimates.UNIV3_MONAD,
    sellGasCost: routeGasEstimates.UNIV3_MONAD,
    useTickSpacingAsKey: true,
    stepGasCost: routeGasEstimates.UNIV3_STEP_MONAD,
  } as const
}

export function factoryPinotFinanceV3(): FactoryV3 {
  return {
    address: '0xfd9c7369347E3b0a80e65223384831B2926ff4D0',
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].PinotFinanceV3,
    buyGasCost: routeGasEstimates.UNIV3_MONAD,
    sellGasCost: routeGasEstimates.UNIV3_MONAD,
    stepGasCost: routeGasEstimates.UNIV3_STEP_MONAD,
  } as const
}

export function factoryLfj(): FactoryHyperBrick {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].LFJ,
    factory: '0xb43120c4745967fa9b93E79C149E66B0f2D6Fe0c',
    router: '0x18556DA13313f3532c54711497A8FedAC273220E',
    pairImplementation: '0x7a5b4e301fc2B148ceFe57257A236EB845082797',
    binSteps: [1, 2, 5, 10, 15, 20, 25, 50, 100],
    defaultBinThreshold: 298n,
    buyGasCost: routeGasEstimates.HYPERBRICK_BUY_MONAD,
    sellGasCost: routeGasEstimates.HYPERBRICK_SELL_MONAD,
    version: LFJVersion.V2_2,
  }
}

export function factoryBeanExchange(): FactoryHyperBrick {
  return {
    provider: LIQUIDITY_PROVIDERS_BY_CHAIN[ChainId.MONAD].BeanExchange,
    factory: '0x8Bb9727Ca742C146563DccBAFb9308A234e1d242',
    router: '0x721aC9E688E6b86F48b08DB2ba2D4B7bBBd12665',
    pairImplementation: zeroAddress, // TO-D0
    binSteps: [1, 2, 5, 10, 15, 20, 25],
    defaultBinThreshold: 298n,
    buyGasCost: routeGasEstimates.HYPERBRICK_BUY_MONAD,
    sellGasCost: routeGasEstimates.HYPERBRICK_SELL_MONAD,
    version: LFJVersion.V1,
  }
}
