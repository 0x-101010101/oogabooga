import { getEnvVarsWithBase } from '@oogabooga/config-manager'
import { getPublicClient } from '@oogabooga/core'
import { treaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph/chain'
import { createPonderDb, eq, type SQL } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import type { PublicAPI } from '@oogabooga/public-api/types'
import type { PublicClient } from 'viem'

export const zVolumeCronSupportedChainIds = z
  .enum(ChainId)
  .extract(['BERACHAIN', 'HYPER_EVM'])

export type VolumeCronChainId = z.infer<typeof zVolumeCronSupportedChainIds>

type Config = {
  client: PublicClient
  chainId: VolumeCronChainId
  startTime: Date
  routerAPIClient: ReturnType<typeof treaty<PublicAPI>>
}

export const isVolumeCronSupportedChainId = (
  chainId: number,
): chainId is VolumeCronChainId =>
  [ChainId.BERACHAIN, ChainId.HYPER_EVM].includes(chainId as VolumeCronChainId)

export const {
  NODE_ENV,
  RPC_URL_BERACHAIN,
  RPC_URL_HYPER_EVM,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CORE_DATABASE_URL,
  PONDER_DATABASE_URL,
  CODEX_API_KEY,
  TOKENS_URL,
  PUBLIC_API_URL_BERACHAIN,
  PUBLIC_API_URL_HYPER_EVM,
  PONDER_SCHEMA_ID,
  OVERRIDE_CHAIN_ID,
} = getEnvVarsWithBase({
  RPC_URL_BERACHAIN: z.url(),
  RPC_URL_HYPER_EVM: z.url(),
  CORE_DATABASE_URL: z.string(),
  PONDER_DATABASE_URL: z.string(),
  TOKENS_URL: z.url(),
  CODEX_API_KEY: z.string(),
  PUBLIC_API_URL_BERACHAIN: z.url(),
  PUBLIC_API_URL_HYPER_EVM: z.url(),
  PONDER_SCHEMA_ID: z.string(),
  OVERRIDE_CHAIN_ID: z.coerce
    .number()
    .pipe(zVolumeCronSupportedChainIds)
    .optional(),
})

export const isLocalRun = NODE_ENV === 'local'

logger.init('update-daily-volume-info-cron', '', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const coreDb = createCoreDb(CORE_DATABASE_URL)
export const ponderDb = createPonderDb(PONDER_DATABASE_URL, PONDER_SCHEMA_ID)

export const filterRunChainIds = (): SQL | undefined => {
  if (!OVERRIDE_CHAIN_ID) return undefined
  return eq(obRouterSwap.chainId, OVERRIDE_CHAIN_ID)
}

export const configMap = {
  [ChainId.BERACHAIN]: {
    client: getPublicClient(
      ChainId.BERACHAIN,
      RPC_URL_BERACHAIN,
    ) as PublicClient,
    chainId: ChainId.BERACHAIN,
    startTime: new Date('2025-12-07T00:00:00Z'),
    routerAPIClient: treaty<PublicAPI>(PUBLIC_API_URL_BERACHAIN),
  },
  [ChainId.HYPER_EVM]: {
    client: getPublicClient(
      ChainId.HYPER_EVM,
      RPC_URL_HYPER_EVM,
    ) as PublicClient,
    chainId: ChainId.HYPER_EVM,
    startTime: new Date('2025-12-07T00:00:00Z'),
    routerAPIClient: treaty<PublicAPI>(PUBLIC_API_URL_HYPER_EVM),
  },
} satisfies Record<VolumeCronChainId, Config>
