import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import '@oogabooga/core/elysia'
import { z, zBoolean } from '@oogabooga/core/zod'
import type { ExtractorConfig } from '@oogabooga/extractor'
import { ChainId } from '@oogabooga/graph'
import {
  type ExtractorSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  isExtractorSupportedChainId,
  publicClientConfig,
} from '@oogabooga/graph/config'
import { http, createPublicClient, zeroAddress } from 'viem'
import type { TokenListAPI } from '../../token-list/src/types'
import {
  algebraFactory,
  bullaFactory,
  factoryBeradrome,
  factoryBerp,
  factoryBex,
  factoryBexV2ComposableStable,
  factoryBexV2Weighted,
  factoryBurrBearFx,
  factoryBurrBearGeneralized,
  factoryBurrBearMultiStable,
  factoryHoneySwap,
  factoryHoneySwapV2,
  factoryMarginal,
  factoryOpenState,
  factoryOrigamiV2,
  factoryPanda,
  henloDexFactory,
  izumiFactory,
  kodiakV2Factory,
  kodiakV3Factory,
  memeswapFactory,
  twinFactory,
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

export const EXTRACTOR_CONFIG: Record<
  ExtractorSupportedChainId,
  ExtractorConfig
> = {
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
    factoryMarginal: factoryMarginal(ChainId.BERACHAIN),
    factoriesWeightedBalancerV2: [
      factoryBurrBearGeneralized(ChainId.BERACHAIN_BARTIO),
    ],
    factoriesFxBalancerV2: [factoryBurrBearFx(ChainId.BERACHAIN_BARTIO)],
    factoriesComposableStableBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN_BARTIO),
    ],
    // factoryWeBera: factoryWeBera(),
    factoryPanda: factoryPanda(ChainId.BERACHAIN_BARTIO),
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
      batch: {
        multicall: true,
      },
      pollingInterval: 200,
    }),
    // factoriesV2: [
    //   kodiakV2Factory(ChainId.BERACHAIN),
    //   memeswapFactory(ChainId.BERACHAIN),
    // ],
    // factoriesV3: [
    //   kodiakV3Factory(ChainId.BERACHAIN),
    //   holdStationFactory(ChainId.BERACHAIN),
    // ],
    // // factoriesIzumi: [izumiFactory(ChainId.BERACHAIN_BARTIO)],
    // factoriesAlgebra: [
    //   // algebraFactory(ChainId.BERACHAIN_BARTIO),
    //   bullaFactory(ChainId.BERACHAIN),
    // ],
    // poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN)],
    // factoryHoneySwapV2: factoryHoneySwapV2(ChainId.BERACHAIN),
    // factoryMarginal: factoryMarginal(ChainId.BERACHAIN),
    // factoriesWeightedBalancerV2: [
    //   factoryBurrBearMultiStable(ChainId.BERACHAIN),
    //   factoryBexV2Weighted(ChainId.BERACHAIN),
    // ],
    // factoriesComposableStableBalancerV2: [
    //   factoryBurrBearMultiStable(ChainId.BERACHAIN),
    //   factoryBexV2ComposableStable(ChainId.BERACHAIN),
    // ],
    // factoriesFxBalancerV2: [factoryBurrBearFx(ChainId.BERACHAIN)],
    // factoryWeBera: factoryWeBera(ChainId.BERACHAIN),
    // factoryPanda: factoryPanda(ChainId.BERACHAIN),
    factoryOrigamiV2: factoryOrigamiV2(),
    factoryOpenState: factoryOpenState(),
    tickHelperContractV3: '0xa73C6F1FeC76D5487dC30bdB8f11d1F390394b48',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN],
    tickHelperContractAlgebra: '0x5e50a44E2939A6AFCe31129d261eb63B704C2630',
    cacheDir: './cache',
    logDepth: 50,
  },
}

export const POOLS_SERIALIZATION_INTERVAL = (_chainId: ChainId) => 1_000
export const REQUESTED_PAIRS_SERIALIZATION_INTERVAL = (_chainId: ChainId) =>
  30_000
