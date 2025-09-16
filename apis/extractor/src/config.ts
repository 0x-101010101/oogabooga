import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { treaty } from '@oogabooga/core/edenTreaty'
import '@oogabooga/core/elysia'
import { z, zBoolean } from '@oogabooga/core/zod'
import type { ExtractorConfig } from '@oogabooga/extractor'
import { ChainId } from '@oogabooga/graph'
import {
  type ExtractorSupportedChainId,
  OB_EXECUTOR_ADDRESS,
  OB_READER_ADDRESS,
  PYTH_ORACLE_ENDPOINT,
  PYTH_RETRY_INTERVAL,
  publicClientConfig,
  REDSTONE_ORACLE_ENDPOINT,
  REDSTONE_RETRY_INTERVAL,
} from '@oogabooga/graph/config'
import { createPublicClient, http, zeroAddress } from 'viem'
import type { TokenListAPI } from '../../token-list/src/types'
import {
  brownFiV2Factory,
  bullaFactory,
  factoryBalancerV3Stable,
  factoryBeradrome,
  factoryBexV2ComposableStable,
  factoryBexV2Weighted,
  factoryBlueberry,
  factoryBurrBearGeneralized,
  factoryBurrBearMultiStable,
  factoryBurve,
  factoryCurveStable,
  factoryCurveV2,
  factoryERC4626,
  factoryGliquid,
  factoryHoneySwapV2,
  factoryHxFinance,
  factoryHybraV2,
  factoryHybraV3,
  factoryHyperBeatStable,
  factoryHyperBrick,
  factoryHypercat,
  factoryHyperSwapV2,
  factoryHyperSwapV3,
  factoryHyperWave,
  factoryHyperWaveHLP,
  factoryIBera,
  factoryKHype,
  factoryKittenSwap,
  factoryKittenSwapAlgebra,
  factoryKittenSwapV3,
  factoryLaminarV2,
  factoryLaminarV3,
  factoryLHype,
  factoryMarginal,
  factoryNabla,
  factoryObric,
  factoryOpenState,
  factoryOrigamiV2,
  factoryPanda,
  factoryPendle,
  factoryProjectXV3,
  factoryRamsesV2,
  factoryRamsesV3,
  factoryStaticPoolsBeraChain,
  factoryStaticPoolsHyperEvm,
  factoryUpHeavalV2,
  factoryUpHeavalV3,
  factoryValantisKHype,
  factoryValantisStHype,
  factoryWeBera,
  factoryWHLP,
  factoryWinnieswap,
  factoryWoofi,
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
  PONDER_URL,
} = getEnvVarsWithBase({
  PORT: zPort(80),
  RPC_URL: z.url(),
  PONDER_URL: z.string().url(),
  CHAIN_ID: z.coerce.number().pipe(z.enum(ChainId)),
  TOKEN_LIST_API: z.url(),
  BROADCAST_URL: z.url(),
  ENABLE_POOL_WATCHING: zBoolean({ defaultValue: true }),
})

export const tokenListApi = treaty<TokenListAPI>(TOKEN_LIST_API)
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
      pollingInterval: 250,
    }),
    factoriesV2: [kodiakV2Factory(ChainId.BERACHAIN), twinFactory()],
    factoryBrownFiV2: brownFiV2Factory(ChainId.BERACHAIN),
    factoriesV3: [
      kodiakV3Factory(ChainId.BERACHAIN),
      holdStationFactory(ChainId.BERACHAIN),
      factoryWinnieswap(),
    ],
    factoriesIzumi: [],
    factoriesAlgebra: [bullaFactory(ChainId.BERACHAIN)],
    // TO-DO combine wasabee and algebra factories
    factoryAlgebraDynamicfee: [wasabeeFactory(ChainId.BERACHAIN)],
    poolsBeradrome: [factoryBeradrome(ChainId.BERACHAIN)],
    factoryHoneySwapV2: factoryHoneySwapV2(ChainId.BERACHAIN),
    factoryMarginal: factoryMarginal(ChainId.BERACHAIN),
    factoriesWeightedBalancerV2: [
      factoryBurrBearGeneralized(ChainId.BERACHAIN),
      factoryBexV2Weighted(ChainId.BERACHAIN),
    ],
    factoriesComposableStableBalancerV2: [
      factoryBurrBearMultiStable(ChainId.BERACHAIN),
      factoryBexV2ComposableStable(ChainId.BERACHAIN),
    ],
    factoryWeBera: IS_PROD ? undefined : factoryWeBera(ChainId.BERACHAIN),
    factoryPanda: factoryPanda(ChainId.BERACHAIN),
    factoryOrigamiV2: factoryOrigamiV2(),
    factoryPendle: factoryPendle(ChainId.BERACHAIN),
    factoryIBera: factoryIBera(ChainId.BERACHAIN),
    factoryObric: factoryObric(ChainId.BERACHAIN),
    factoryStaticPool: factoryStaticPoolsBeraChain(),
    factoryOpenState: factoryOpenState(),
    factoryNabla: factoryNabla(),
    factoryWoofi: IS_PROD ? undefined : factoryWoofi(ChainId.BERACHAIN),
    factoryERC4626: factoryERC4626(ChainId.BERACHAIN),
    factoryBurve: factoryBurve(),
    tickHelperContractV3: '0xa73C6F1FeC76D5487dC30bdB8f11d1F390394b48',
    OBReader: OB_READER_ADDRESS[ChainId.BERACHAIN],
    tickHelperContractAlgebra: '0x5e50a44E2939A6AFCe31129d261eb63B704C2630',
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    cacheDir: './cache',
    logDepth: 50,
    ponderSubgraphUrl: PONDER_URL,
    debug: !IS_PROD,
    redstoneBaseEndpoint: REDSTONE_ORACLE_ENDPOINT,
    redstoneRetryInterval: REDSTONE_RETRY_INTERVAL,
    enableLiquidityFilter: !IS_PROD,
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
    tickHelperContractV3: '0xfa0276F06161cC2f66Aa51f3500484EdF8Fc94bB',
    OBReader: OB_EXECUTOR_ADDRESS[ChainId.BERACHAIN_BEPOLIA],
    tickHelperContractAlgebra: zeroAddress, // TODO
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    redstoneBaseEndpoint: REDSTONE_ORACLE_ENDPOINT,
    redstoneRetryInterval: REDSTONE_RETRY_INTERVAL,
    cacheDir: './cache',
    logDepth: 50,
    ponderSubgraphUrl: PONDER_URL,
    debug: !IS_PROD,
    enableLiquidityFilter: !IS_PROD,
  },
  [ChainId.HYPER_EVM]: {
    client: createPublicClient({
      ...publicClientConfig[ChainId.HYPER_EVM],
      transport: http(RPC_URL),
      batch: {
        multicall: true,
      },
      pollingInterval: 200,
    }),
    factoriesV2: [
      factoryHyperSwapV2(),
      factoryLaminarV2(),
      factoryUpHeavalV2(),
    ],
    factoriesV3: [
      factoryHyperSwapV3(),
      factoryLaminarV3(),
      factoryHybraV3(),
      factoryKittenSwapV3(),
      factoryProjectXV3(),
      factoryRamsesV3(),
      factoryUpHeavalV3(),
    ],
    factoriesAlgebra: [factoryHypercat()],
    factoryValantis: [factoryValantisStHype(), factoryValantisKHype()],
    factoryCurveStable: factoryCurveStable(),
    // TO-DO combine wasabee and algebra factories
    factoryAlgebraDynamicfee: [
      factoryGliquid(),
      factoryKittenSwapAlgebra(),
      factoryHxFinance(),
    ],
    factoryVelodrome: [
      factoryKittenSwap(),
      factoryHybraV2(),
      factoryRamsesV2(),
    ],
    factoryBrownFiV2: IS_PROD ? undefined : brownFiV2Factory(ChainId.HYPER_EVM),
    factoryCurveV2: factoryCurveV2(),
    factoryWoofi: factoryWoofi(ChainId.HYPER_EVM),
    factoryKhype: factoryKHype(),
    factoryLhype: factoryLHype(),
    factoryHyperBrick: factoryHyperBrick(),
    factoryStaticPool: factoryStaticPoolsHyperEvm(),
    factoryERC4626: factoryERC4626(ChainId.HYPER_EVM),
    factoryHyperBeatStable: factoryHyperBeatStable(),
    factoriesBalancerV3StablePool: IS_PROD ? [] : [factoryBalancerV3Stable()],
    factoryPendle: factoryPendle(ChainId.HYPER_EVM),
    boringVaultFactories: IS_PROD
      ? undefined
      : [factoryHyperWave(), factoryHyperWaveHLP(), factoryWHLP()],
    factoryBlueberry: factoryBlueberry(),
    tickHelperContractV3: '0x8F1eA97FfDfEDA3bE7EabfED95eF49f909b2975A',
    OBReader: OB_READER_ADDRESS[ChainId.HYPER_EVM],
    pythBaseEndpoint: PYTH_ORACLE_ENDPOINT,
    pythRetryInterval: PYTH_RETRY_INTERVAL,
    redstoneBaseEndpoint: REDSTONE_ORACLE_ENDPOINT,
    redstoneRetryInterval: REDSTONE_RETRY_INTERVAL,
    tickHelperContractAlgebra: '0x13fcE0acbe6Fb11641ab753212550574CaD31415',
    cacheDir: './cache',
    logDepth: 50,
    maxCallsInOneBatch: 50,
    ponderSubgraphUrl: PONDER_URL,
    enableLiquidityFilter: !IS_PROD,
  },
}

export const POOLS_SERIALIZATION_INTERVAL = (_chainId: ChainId) => 1_000
export const REQUESTED_PAIRS_SERIALIZATION_INTERVAL = (_chainId: ChainId) =>
  30_000
