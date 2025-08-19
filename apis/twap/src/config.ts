import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z, zBoolean } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import { publicClientConfig } from '@oogabooga/graph/config'
import {
  getBrahmaBaseUrl,
  getBrahmaRegistryId,
  type TwapApiSupportedChainId,
} from '@oogabooga/twap'
import { createPublicClient, http, type PublicClient } from 'viem'

export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  RPC_URL_MAINNET,
  BRAHMA_API_KEY,
  CHAIN_ID,
  OVERRIDE_TOKEN_GATE,
} = getEnvVarsWithBase({
  PORT: zPort(88),
  CHAIN_ID: z.string(),
  RPC_URL_MAINNET: z.string().url(),
  BRAHMA_API_KEY: z.string(),
  BRAHMA_REGISTRY_ID: z.string(),
  OVERRIDE_TOKEN_GATE: zBoolean({ defaultValue: false }),
})

export const isProd = NODE_ENV === 'production'
export const BRAHMA_BASE_URL = getBrahmaBaseUrl(isProd)
export const BRAHMA_REGISTRY_ID = getBrahmaRegistryId(isProd)
export const BOOGA_THRESHOLD = 5000n * 10n ** 18n

type Config = {
  client: PublicClient
}

export const clientMap = {
  [ChainId.BERACHAIN]: {
    client: createPublicClient({
      transport: http(RPC_URL_MAINNET),
      batch: {
        multicall: true,
      },
      chain: publicClientConfig[ChainId.BERACHAIN].chain,
    }),
  },
} satisfies Record<TwapApiSupportedChainId, Config>
