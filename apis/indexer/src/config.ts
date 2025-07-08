import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { globalConfigs } from '@oogabooga/config-manager/config'
import { edenTreaty } from '@oogabooga/core/edenTreaty'
import { z } from '@oogabooga/core/zod'
import type { ExtractorAPI } from '@oogabooga/extractor-api/types'
import { ChainId } from '@oogabooga/graph'
import type { ExtractorSupportedChainId } from '@oogabooga/graph/config'
import type { Address } from 'viem'

export const INDEXER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
] as const

type IndexerSupportedChainId = (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number]

function isIndexerSupportedChainId(
  chainId: number,
): chainId is (typeof INDEXER_SUPPORTED_CHAIN_IDS)[number] {
  return INDEXER_SUPPORTED_CHAIN_IDS.includes(
    chainId as IndexerSupportedChainId,
  )
}

export const {
  CHAIN_ID,
  EXTRACTOR_URL,
  NODE_ENV,
  PONDER_DATABASE_URL,
  PORT,
  RPC_URL,
  ROUTER_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  TOKENS_URL,
  TWITTER_TOKEN,
  CORE_DATABASE_URL,
  PONDER_SCHEMA_ID,
  EXTRACTOR_URL_HYPER_EVM,
} = getEnvVarsWithBase({
  PORT: zPort(86),
  ROUTER_URL: z.string().url(),
  TOKENS_URL: z.string().url(),
  EXTRACTOR_URL: z.string().url(),
  EXTRACTOR_URL_HYPER_EVM: z.string().url(),
  RPC_URL: z.string().url(),
  PONDER_DATABASE_URL: z.string().url(),
  CORE_DATABASE_URL: z.string().url(),
  CHAIN_ID: z.coerce.number().refine(isIndexerSupportedChainId),
  TWITTER_TOKEN: z.string(),
  PONDER_SCHEMA_ID: z.string(),
})

export const ANALYTICS_SUPPORTED_CHAIN_IDS = [
  ChainId.HYPER_EVM,
  ChainId.BERACHAIN,
] as const

export type AnalyticsChainId = (typeof ANALYTICS_SUPPORTED_CHAIN_IDS)[number]

export const STATS_CACHE_INTERVALS = 60 * 60 // 1hr

export const VOLUME_ANALYTICS_START_TIME = 1723852800 // 17th August 2024

export const COMPETITION_END_TIME = 1738074922

export const LUCKY_TRADER_TIMESTAMP = 1737815722

export const POWER_HOUR_START_TIME = 1737830707

export const OB_TRADING_LEDGER_CONTRACT =
  globalConfigs[NODE_ENV].tradingCompetitionContractDomain.contract

export const OB_TRADING_DISTRIBUTION_AMOUNT =
  globalConfigs[NODE_ENV].tradingCompetitionStartingBalance

export const ExtractorUrlToChainId: Record<ExtractorSupportedChainId, string> =
  {
    [ChainId.BERACHAIN]: EXTRACTOR_URL,
    [ChainId.BERACHAIN_BEPOLIA]: EXTRACTOR_URL,
    [ChainId.HYPER_EVM]: EXTRACTOR_URL_HYPER_EVM,
  }
export const getExtractorClient = (chainId: ExtractorSupportedChainId) => {
  return edenTreaty<ExtractorAPI>(ExtractorUrlToChainId[chainId])
}

// balcklist to detect meme or scam tokens that distort volume calculations
// https://berascan.com/tx/0x6af102104f42dd5578bc654b77b01fa9cac89b4c91c3a14d9b2d8f0a36d141a8
export const OB_VOLUME_ADDRESS_BLACKLIST: Address[] = [
  '0x4c94c067344963c2db3d8e7a70ea70aee26b0e4b',
  '0x45a852c3894530361897f05ba5cf96698fc2af01',
  '0x3887251eb209590a7515417efe8af637f8135326',
]
