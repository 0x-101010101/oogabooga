import { t, tAddress, tEnumNumberLiteral, tHex } from '@oogabooga/core/elysia'
import { ChainId } from '@oogabooga/graph/chain'
import { ANALYTICS_SUPPORTED_CHAIN_IDS } from './config'
import { timeUnit } from './types'

export const analyticsSupportedchainIdschema = tEnumNumberLiteral(
  ANALYTICS_SUPPORTED_CHAIN_IDS,
  ChainId.BERACHAIN,
)

export const analyticsChainIdQuery = t.Optional(
  t.Object({ chainId: analyticsSupportedchainIdschema }),
)

export const timeBasedAnalyticsQuerySchema = t.Object({
  interval: t.UnionEnum(timeUnit, { default: 'day' }),
  chainId: t.Optional(analyticsSupportedchainIdschema),
})
export const transactionHistoryQuerySchema = t.Object({
  size: t.Optional(t.Number({ default: 10 })),
  page: t.Optional(t.Number({ default: 0 })),
  hash: t.Optional(tHex()),
  address: t.Optional(tAddress()),
  token: t.Optional(tAddress()),
  chainId: t.Optional(analyticsSupportedchainIdschema),
})

export const queryLeaderBoardSchema = t.Object({
  size: t.Optional(t.Number({ default: 50 })),
  page: t.Optional(t.Number({ default: 0 })),
  user: tAddress(),
})
