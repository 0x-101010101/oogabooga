import { getEnvVarsWithBase } from '@oogabooga/config-manager'
import { getPublicClient } from '@oogabooga/core'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { logger } from '@oogabooga/core/logger'
import { z } from '@oogabooga/core/zod'
import { createCoreDb, eq, type SQL } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph'
import { createPonderDb } from '@oogabooga/ponder'
import { obRouterSwap } from '@oogabooga/ponder/ponder-schema'
import type { RouterAPI } from '@oogabooga/router-api/types'
import type { PublicClient } from 'viem'

export const VOLUME_CRON_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
] as const

export type VolumeCronChainId = (typeof VOLUME_CRON_SUPPORTED_CHAIN_IDS)[number]

type Config = {
  client: PublicClient
  chainId: VolumeCronChainId
  startTime: Date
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
  ROUTER_URL,
  PONDER_SCHEMA_ID,
  OVERRIDE_CHAIN_ID,
} = getEnvVarsWithBase({
  RPC_URL_BERACHAIN: z.string().url(),
  RPC_URL_HYPER_EVM: z.string().url(),
  CORE_DATABASE_URL: z.string(),
  PONDER_DATABASE_URL: z.string(),
  TOKENS_URL: z.string().url(),
  CODEX_API_KEY: z.string(),
  ROUTER_URL: z.string().url(),
  PONDER_SCHEMA_ID: z.string(),
  OVERRIDE_CHAIN_ID: z.coerce
    .number()
    .refine(isVolumeCronSupportedChainId)
    .optional(),
})

export const isLocalRun = NODE_ENV === 'local'

logger.init('update-daily-volume-info-cron', '', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const coreDb = createCoreDb(CORE_DATABASE_URL)
export const ponderDb = createPonderDb(PONDER_DATABASE_URL, PONDER_SCHEMA_ID)
export const routerAPIClient = edenTreaty<RouterAPI>(ROUTER_URL)

export const filterRunChainIds = (): SQL<unknown> | undefined => {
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
    startTime: new Date('2025-02-06T00:00:00Z'),
  },
  [ChainId.HYPER_EVM]: {
    client: getPublicClient(
      ChainId.HYPER_EVM,
      RPC_URL_HYPER_EVM,
    ) as PublicClient,
    chainId: ChainId.HYPER_EVM,
    startTime: new Date('2025-06-30T14:00:00Z'),
  },
} satisfies Record<VolumeCronChainId, Config>
