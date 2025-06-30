import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import '@oogabooga/core/elysia'
import { z, zBoolean } from '@oogabooga/core/zod'
import type { ExtractorConfig } from '@oogabooga/extractor'
import { ChainId, LiquidityProviders } from '@oogabooga/graph'
import {
  type ExtractorSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  PYTH_ORACLE_ENDPOINT,
  PYTH_RETRY_INTERVAL,
  isExtractorSupportedChainId,
  publicClientConfig,
} from '@oogabooga/graph/config'
import { http, createPublicClient, zeroAddress } from 'viem'
import type { TokenListAPI } from '../../token-list/src/types'
import {
  brownFiFactory,
  bullaFactory,
  factoryBeradrome,
  factoryBexV2ComposableStable,
  factoryBexV2Weighted,
  factoryBurrBearFx,
  factoryBurrBearMultiStable,
  factoryHoneySwapV2,
  factoryHybraV3,
  factoryIBera,
  factoryMarginal,
  factoryObric,
  factoryOpenState,
  factoryOrigamiV2,
  factoryPanda,
  factoryPendle,
  factoryStaticPools,
  factoryWeBera,
  holdStationFactory,
  kodiakV2Factory,
  kodiakV3Factory,
  twinFactory,
  wasabeeFactory,
} from './factories'

export const {
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CHAIN_ID,
  RPC_URL,
  NODE_ENV,
  TOKEN_LIST_API,
  BROADCAST_URL,
  ENABLE_POOL_WATCHING,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  RPC_URL: z.string().url(),
  CHAIN_ID: z.coerce.number().refine((x) => isExtractorSupportedChainId(x)),
  TOKEN_LIST_API: z.string().url(),
  BROADCAST_URL: z.string().url(),
  ENABLE_POOL_WATCHING: zBoolean({ defaultValue: true }),
})

export const tokenListApi = edenTreaty<TokenListAPI>(TOKEN_LIST_API)
export type TokenApi = typeof tokenListApi

export const IS_PROD = NODE_ENV === 'production'

export const EXTRACTOR_CONFIG: Record<
  ExtractorSupportedChainId,
  ExtractorConfig
> = {
  [ChainId.BERACHAIN]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.BERACHAIN],
      transport: http(RPC_URL),
      batch: {
        multicall: true,
      },
      pollingInterval: 400,
    }),
    factoriesV2: [
      kodiakV2Factory(ChainId.BERACHAIN),
      // memeswapFactory(ChainId.BERACHAIN),
      twinFactory(),
    ],
    factoryBrownFi: brownFiFactory(ChainId.BERACHAIN),
    factoriesV3: [
      kodiakV3Factory(ChainId.BERACHAIN),
      holdStationFactory(ChainId.BERACHAIN),
    ],
    factoriesIzumi: [],
    factoriesAlgebra: [bullaFactory(ChainId.BERACHAIN)],
    factoryWasabee: wasabeeFactory(ChainId.BERACHAIN),
    poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN)],
    factoryHoneySwapV2: factoryHoneySwapV2(ChainId.BERACHAIN),
    factoryMarginal: factoryMarginal(ChainId.BERACHAIN),
    factoriesWeightedBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN),
      factoryBexV2Weighted(ChainId.BERACHAIN),
    ],
    factoriesComposableStableBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN),
      factoryBexV2ComposableStable(ChainId.BERACHAIN),
    ],
    factoriesFxBalancerV2: [factoryBurrBearFx(ChainId.BERACHAIN)],
    factoryWeBera: IS_PROD ? undefined : factoryWeBera(ChainId.BERACHAIN),
    factoryPanda: factoryPanda(ChainId.BERACHAIN),
    factoryOrigamiV2: factoryOrigamiV2(),
    factoryOpenState: factoryOpenState(),
    factoryPendle: factoryPendle(),
    factoryIBera: factoryIBera(ChainId.BERACHAIN),
    factoryObric: factoryObric(ChainId.BERACHAIN),
    factoryStaticPool: factoryStaticPools(),
    // factoryNabla: factoryNabla(),
    tickHelperContractV3: '0xa73C6F1FeC76D5487dC30bdB8f11d1F390394b48',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN],
    tickHelperContractAlgebra: '0x5e50a44E2939A6AFCe31129d261eb63B704C2630',
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    cacheDir: './cache',
    logDepth: 50,
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.BERACHAIN_BEPOLIA],
      transport: http(RPC_URL),
      batch: {
        multicall: true,
      },
      pollingInterval: 2000,
    }),
    factoriesV2: [kodiakV2Factory(ChainId.BERACHAIN_BEPOLIA)],
    factoriesV3: [kodiakV3Factory(ChainId.BERACHAIN_BEPOLIA)],
    // factoryHoneySwapV2: factoryHoneySwapV2(ChainId.BERACHAIN),
    // factoriesWeightedBalancerV2: [
    //   factoryBexV2Weighted(ChainId.BERACHAIN),
    // ],
    // factoriesComposableStableBalancerV2: [
    //   factoryBexV2ComposableStable(ChainId.BERACHAIN),
    // ],
    tickHelperContractV3: '0xfa0276F06161cC2f66Aa51f3500484EdF8Fc94bB',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN],
    tickHelperContractAlgebra: zeroAddress, // TODO
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    cacheDir: './cache',
    logDepth: 50,
  },
  [ChainId.HYPER_EVM]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.HYPER_EVM],
      pollingInterval: 200,
    }),
    factoriesV2: [
      {
        address: '0x724412C00059bf7d6ee7d4a1d0D5cd4de3ea1C48',
        provider: LiquidityProviders.HyperSwapV2,
        fee: 0.003,
        initCodeHash:
          '0xc83d9df19c8c8a0a1229bd3122cbb86fd8ff56f79cc6781c15999d39425466e9',
      },
      {
        address: '0xDa12F450580A4cc485C3b501BAB7b0B3cbc3B31B',
        provider: LiquidityProviders.LaminarV2,
        fee: 0.003,
        initCodeHash:
          '0xbdd90b67daecac120b3b831801afaa16a451740b3f12d29c57685e9357d87f3a',
      },
    ],
    factoriesV3: [
      {
        address: '0xB1c0fa0B789320044A6F623cFe5eBda9562602E3',
        provider: LiquidityProviders.HyperSwapV3,
        initCodeHash:
          '0xe3572921be1688dba92df30c6781b8770499ff274d20ae9b325f4242634774fb',
      },
      {
        address: '0x40059a6f242c3de0e639693973004921b04d96ad',
        provider: LiquidityProviders.LaminarV3,
        initCodeHash:
          '0x37dc715da5db6e8a4a7c5306fa01aad3ce7450a2013b27b10119c0e85dcf602b',
      },
      factoryHybraV3(),
    ],
    factoriesAlgebra: [
      {
        address: '0x10253594A832f967994b44f33411940533302ACb',
        provider: LiquidityProviders.GLiquid,
      },
    ],
    tickHelperContractV3: '0x8F1eA97FfDfEDA3bE7EabfED95eF49f909b2975A',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.HYPER_EVM],
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    tickHelperContractAlgebra: '0x13fcE0acbe6Fb11641ab753212550574CaD31415',
    cacheDir: './cache',
    logDepth: 50,
  },
}

export const POOLS_SERIALIZATION_INTERVAL = (_chainId: ChainId) => 1_000
export const REQUESTED_PAIRS_SERIALIZATION_INTERVAL = (_chainId: ChainId) =>
  30_000
