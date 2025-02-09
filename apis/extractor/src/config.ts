import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { getEnvOrThrow } from '@oogabooga/core'
import '@oogabooga/core/elysia'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { TokenListAPI } from '@oogabooga/token-list-api/types'
import type {
  ExtractorConfig,
  FactoryAlgebra,
  FactoryBalancerV2,
  FactoryBeradrome,
  FactoryBerp,
  FactoryBex,
  FactoryMarginal,
  FactoryPanda,
  FactoryV2,
  FactoryV3,
  FactoryWeBera,
} from '@sushiswap/extractor'
import type {
  FactoryHoneySwap,
  FactoryHoneySwapV2,
} from '@sushiswap/extractor/dist/HoneySwap/types'
import { HONEY, WEHONEY } from 'sushi'
import { ChainId } from 'sushi/chain'
import {
  ALGEBRA_FACTORY_ADDRESS,
  type AlgebraChainId,
  BERACHAIN_SWAP_SUBGRAPH,
  BERACHAIN_SWAP_VAULT,
  BERADROME_FACTORY_ADDRESS,
  BULLA_FACTORY_ADDRESS,
  BURR_BEAR_SUBGRAPH,
  BURR_BEAR_VAULT,
  type BerachainSwapSupportedChainIds,
  type BeradromeChainId,
  type BullaSupportedChainId,
  type BurrBearSupportedChainIds,
  type ExtractorSupportedChainId,
  HENLO_DEX_FACTORY_ADDRESS,
  HENLO_DEX_INIT_CODE_HASH,
  HOLD_STATION_FACTORY_ADDRESS,
  HOLD_STATION_INIT_HASH,
  HONEYSWAP_FACTORY_ADDRESS,
  HONEYSWAP_V2_FACTORY_ADDRESS,
  type HenloDexChainId,
  type HoldStationSupportedChainId,
  type HoneySwapChainId,
  type HoneySwapV2ChainId,
  IZUMI_FACTORY_ADDRESS,
  IZUMI_INIT_CODE_HASH,
  type IzumiChainId,
  KODIAK_V2_FACTORY_ADDRESS,
  KODIAK_V2_INIT_CODE_HASH,
  KODIAK_V3_FACTORY_ADDRESS,
  KODIAK_V3_INIT_CODE_HASH,
  type KodiakV2ChainId,
  type KodiakV3ChainId,
  MEMESWAP_FACTORY_ADDRESS,
  MEMESWAP_INIT_HASH,
  type MemeSwapSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  PANDA_FACTORY_ADDRESS,
  PYTH_ORACLE_ENDPOINT,
  PYTH_RETRY_INTERVAL,
  type PandaSupportedChainId,
  isExtractorSupportedChainId,
  publicClientConfig,
} from 'sushi/config'
import { LiquidityProviders } from 'sushi/router'
import { http, createPublicClient, zeroAddress } from 'viem'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CHAIN_ID,
  NODE_ENV,
  TOKEN_LIST_API,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  CHAIN_ID: z.coerce.number().refine((x) => isExtractorSupportedChainId(x)),
  TOKEN_LIST_API: z.string().url(),
})

export const tokenListApi = edenTreaty<TokenListAPI>(TOKEN_LIST_API)
export type TokenApi = typeof tokenListApi

const IS_PROD = NODE_ENV === 'production'

function izumiFactory(chainId: IzumiChainId) {
  return {
    address: IZUMI_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.Izumi,
    initCodeHash: IZUMI_INIT_CODE_HASH[chainId],
  } as const
}

// Honeypot
function henloDexFactory(chainId: HenloDexChainId): FactoryV2 {
  return {
    address: HENLO_DEX_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.Honeypot,
    fee: 0.003,
    initCodeHash: HENLO_DEX_INIT_CODE_HASH[chainId],
  } as const
}

// Kodiak V2
function kodiakV2Factory(chainId: KodiakV2ChainId): FactoryV2 {
  return {
    address: KODIAK_V2_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.KodiakV2,
    fee: 0.003,
    initCodeHash: KODIAK_V2_INIT_CODE_HASH[chainId],
  } as const
}

// Memeswap
function memeswapFactory(chainId: MemeSwapSupportedChainId): FactoryV2 {
  return {
    address: MEMESWAP_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.Memeswap,
    fee: 0.01,
    initCodeHash: MEMESWAP_INIT_HASH[chainId],
  } as const
}

function twinFactory(): FactoryV2 {
  return {
    address: '0x3feA614ccF55176dAa6c646F33A5992343f5126A',
    provider: LiquidityProviders.Twin,
    fee: 0.003,
    initCodeHash:
      '0xeb92202f6ba723fea85358b1ac9ab4bcb0cde6d2702cec2bf4168eb8cec42ba3',
  } as const
}

function kodiakV3Factory(chainId: KodiakV3ChainId): FactoryV3 {
  return {
    address: KODIAK_V3_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.KodiakV3,
    initCodeHash: KODIAK_V3_INIT_CODE_HASH[chainId],
    feeSpacingMap: {
      100: 1,
      500: 10,
      3000: 60,
      10_000: 200,
      20_000: 400,
    },
  } as const
}

function holdStationFactory(chainId: HoldStationSupportedChainId): FactoryV3 {
  return {
    address: HOLD_STATION_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.HoldStation,
    initCodeHash: HOLD_STATION_INIT_HASH[chainId],
  } as const
}

// Algebra - frontend called Grizzly
function algebraFactory(chainId: AlgebraChainId): FactoryAlgebra {
  return {
    address: ALGEBRA_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.Grizzly,
  } as const
}

// Uses Algebra
function bullaFactory(chainId: BullaSupportedChainId): FactoryAlgebra {
  return {
    address: BULLA_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.Bulla,
  } as const
}

function factoryBeradrome(chainId: BeradromeChainId): FactoryBeradrome {
  return {
    address: BERADROME_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.Beradrome,
  }
}

function factoryBex(): FactoryBex {
  return {
    beraCrocMultiSwap: '0x21e2C0AFd058A89FCf7caf3aEA3cB84Ae977B73D',
    crocSwapDex: '0xAB827b1Cc3535A9e549EE387A6E9C3F02F481B49',
    crocQuery: '0x8685CE9Db06D40CBa73e3d09e6868FE476B5dC89',
    subgraphUrl:
      'https://api.goldsky.com/api/public/project_clq1h5ct0g4a201x18tfte5iv/subgraphs/bex-subgraph/v1/gn',
    provider: LiquidityProviders.Bex,
  }
}

function factoryBerp(): FactoryBerp {
  return {
    vaultToken: '0x1306D3c36eC7E38dd2c128fBe3097C2C2449af64',
    assetToken: '0x0E4aaF1351de4c0264C5c7056Ef3777b41BD8e03',
    provider: LiquidityProviders.Berps,
  }
}

function factoryHoneySwap(chainId: HoneySwapChainId): FactoryHoneySwap {
  return {
    honey: HONEY[chainId].address,
    honeyFactory: HONEYSWAP_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.HoneySwap,
  }
}

function factoryHoneySwapV2(chainId: HoneySwapV2ChainId): FactoryHoneySwapV2 {
  return {
    honey: HONEY[chainId].address,
    honeyFactory: HONEYSWAP_V2_FACTORY_ADDRESS[chainId],
    provider: LiquidityProviders.HoneySwap,
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
  }
}

function factoryMarginal(): FactoryMarginal {
  return {
    subgraphUrl:
      'https://api.goldsky.com/api/public/project_clzskpdib2r6301oscaxh0lab/subgraphs/marginal-v1-bartio/1.0.2/gn',
    factory: '0x8a3B8cd1cf9B3e4E552a1F8d6C4BC4d3A97C5a6a',
    provider: LiquidityProviders.Marginal,
  }
}

export function factoryBexV2Weighted(
  chainId: BerachainSwapSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BERACHAIN_SWAP_SUBGRAPH[chainId],
    vault: BERACHAIN_SWAP_VAULT[chainId],
    provider: LiquidityProviders.BerachainSwapWeighted,
  }
}

export function factoryBexV2ComposableStable(
  chainId: BerachainSwapSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BERACHAIN_SWAP_SUBGRAPH[chainId],
    vault: BERACHAIN_SWAP_VAULT[chainId],
    provider: LiquidityProviders.BerachainSwapComposableStable,
  }
}

function factoryBurrBearMultiStable(
  chainId: BurrBearSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BURR_BEAR_SUBGRAPH[chainId],
    vault: BURR_BEAR_VAULT[chainId],
    provider: LiquidityProviders.BurrBearMultiStable,
  }
}

function factoryBurrBearGeneralized(
  chainId: BurrBearSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BURR_BEAR_SUBGRAPH[chainId],
    vault: BURR_BEAR_VAULT[chainId],
    provider: LiquidityProviders.BurrBearGeneralized,
  }
}

function factoryBurrBearFx(
  chainId: BurrBearSupportedChainIds,
): FactoryBalancerV2 {
  return {
    subgraphUrl: BURR_BEAR_SUBGRAPH[chainId],
    vault: BURR_BEAR_VAULT[chainId],
    provider: LiquidityProviders.BurrBearFx,
  }
}

function factoryWeBera(): FactoryWeBera {
  return {
    vaults: [
      {
        vault: WEHONEY[ChainId.BERACHAIN_BARTIO].address,
        asset: HONEY[ChainId.BERACHAIN_BARTIO].address,
      },
    ],
  }
}

function factoryPanda(chainId: PandaSupportedChainId): FactoryPanda {
  return {
    factory: PANDA_FACTORY_ADDRESS[chainId],
  }
}

const RPC_URL = getEnvOrThrow('RPC_URL')

export const EXTRACTOR_CONFIG: Record<
  ExtractorSupportedChainId,
  ExtractorConfig
> = {
  [ChainId.BERACHAIN_ARTIO]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.BERACHAIN_ARTIO],
      transport: http(RPC_URL),
    }),
    factoriesV2: [
      henloDexFactory(ChainId.BERACHAIN_ARTIO),
      kodiakV2Factory(ChainId.BERACHAIN_ARTIO),
    ],
    factoriesV3: [kodiakV3Factory(ChainId.BERACHAIN_ARTIO)],
    factoriesIzumi: [izumiFactory(ChainId.BERACHAIN_ARTIO)],
    factoriesAlgebra: [algebraFactory(ChainId.BERACHAIN_ARTIO)],
    poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN_ARTIO)],
    tickHelperContractV3: '0xB61d4eE5CD4EFA4BC293DD3c62d8A448Beb46D46',
    tickHelperContractAlgebra: '0x04E3B18F455beb9765873755Ee78961cF6Fb1a9e',
    // Filler, not actually being used
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN_BARTIO],
    cacheDir: './cache',
    logDepth: 50,
  },
  [ChainId.BERACHAIN_BARTIO]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.BERACHAIN_BARTIO],
      transport: http(RPC_URL),
      pollingInterval: 1_000,
    }),
    factoriesV2: [
      kodiakV2Factory(ChainId.BERACHAIN_BARTIO),
      henloDexFactory(ChainId.BERACHAIN_BARTIO),
      memeswapFactory(ChainId.BERACHAIN_BARTIO),
      twinFactory(),
    ],
    factoriesV3: [kodiakV3Factory(ChainId.BERACHAIN_BARTIO)],
    factoriesIzumi: [izumiFactory(ChainId.BERACHAIN_BARTIO)],
    factoriesAlgebra: [
      algebraFactory(ChainId.BERACHAIN_BARTIO),
      bullaFactory(ChainId.BERACHAIN_BARTIO),
    ],
    poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN_BARTIO)],
    factoriesBex: [factoryBex()],
    factoriesBerp: [factoryBerp()],
    factoryHoneySwap: factoryHoneySwap(ChainId.BERACHAIN_BARTIO),
    factoryMarginal: factoryMarginal(),
    factoriesWeightedBalancerV2: [
      factoryBurrBearGeneralized(ChainId.BERACHAIN_BARTIO),
    ],
    factoriesFxBalancerV2: [factoryBurrBearFx(ChainId.BERACHAIN_BARTIO)],
    factoriesComposableStableBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN_BARTIO),
    ],
    factoryWeBera: factoryWeBera(),
    factoryPanda: !IS_PROD ? factoryPanda(ChainId.BERACHAIN_BARTIO) : undefined,
    tickHelperContractV3: '0x612df7be5da2bacfd6bd5d20dab99cd3d5378e32',
    tickHelperContractAlgebra: '0x8b02C55d916b48f8D0B9d3c3f853809828D9074D',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN_BARTIO],
    cacheDir: './cache',
    logDepth: 50,
  },
  [ChainId.BERACHAIN_CARTIO]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.BERACHAIN_CARTIO],
      transport: http(RPC_URL),
    }),
    factoriesV2: [kodiakV2Factory(ChainId.BERACHAIN_CARTIO)],
    factoriesV3: [kodiakV3Factory(ChainId.BERACHAIN_CARTIO)],
    // factoriesIzumi: [izumiFactory(ChainId.BERACHAIN_BARTIO)],
    // factoriesAlgebra: [
    //   algebraFactory(ChainId.BERACHAIN_BARTIO),
    //   bullaFactory(),
    // ],
    // poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN_BARTIO)],
    // factoriesBex: [factoryBex()],
    // factoriesBerp: [factoryBerp()],
    factoryHoneySwapV2: factoryHoneySwapV2(ChainId.BERACHAIN_CARTIO),
    // factoryMarginal: factoryMarginal(),
    factoriesWeightedBalancerV2: [
      factoryBexV2Weighted(ChainId.BERACHAIN_CARTIO),
    ],
    factoriesComposableStableBalancerV2: [
      factoryBexV2ComposableStable(ChainId.BERACHAIN_CARTIO),
    ],
    // factoryWeBera: factoryWeBera(),
    tickHelperContractV3: '0x1D71baA7c98fEd56804Aee5FDfeB4F62Dc6e974E',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN_CARTIO],
    // TODO: add once deployed
    tickHelperContractAlgebra: zeroAddress,
    cacheDir: './cache',
    logDepth: 50,
  },
  [ChainId.BERACHAIN]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.BERACHAIN],
      transport: http(RPC_URL),
    }),
    factoriesV2: [
      kodiakV2Factory(ChainId.BERACHAIN),
      memeswapFactory(ChainId.BERACHAIN),
    ],
    factoriesV3: [
      kodiakV3Factory(ChainId.BERACHAIN),
      holdStationFactory(ChainId.BERACHAIN),
    ],
    // // factoriesIzumi: [izumiFactory(ChainId.BERACHAIN_BARTIO)],
    factoriesAlgebra: [
      // algebraFactory(ChainId.BERACHAIN_BARTIO),
      bullaFactory(ChainId.BERACHAIN),
    ],
    // poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN)],
    // factoriesBex: [factoryBex()],
    // factoriesBerp: [factoryBerp()],
    factoryHoneySwapV2: factoryHoneySwapV2(ChainId.BERACHAIN),
    // factoryMarginal: factoryMarginal(),
    factoriesWeightedBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN),
      factoryBexV2Weighted(ChainId.BERACHAIN),
    ],
    factoriesComposableStableBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN),
      factoryBexV2ComposableStable(ChainId.BERACHAIN),
    ],
    factoriesFxBalancerV2: [factoryBurrBearFx(ChainId.BERACHAIN)],
    // factoryWeBera: factoryWeBera(),
    factoryPanda: factoryPanda(ChainId.BERACHAIN),
    tickHelperContractV3: '0xa73C6F1FeC76D5487dC30bdB8f11d1F390394b48',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN],
    tickHelperContractAlgebra: '0x5e50a44E2939A6AFCe31129d261eb63B704C2630',
    cacheDir: './cache',
    logDepth: 50,
  },
}

export const POOLS_SERIALIZATION_INTERVAL = (_chainId: ChainId) => 1_000
export const REQUESTED_PAIRS_SERIALIZATION_INTERVAL = (_chainId: ChainId) =>
  120_000
