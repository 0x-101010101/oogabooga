import { tAddress, tHex } from '@oogabooga/core/elysia'
import { t } from '@oogabooga/core/elysia'
import { timeUnit } from './types'

export const timeBasedAnalyticsQuerySchema = t.Object({
  interval: t.UnionEnum(timeUnit, { default: 'day' }),
})

export const transactionHistoryQuerySchema = t.Object({
  size: t.Optional(t.Number({ default: 10 })),
  page: t.Optional(t.Number({ default: 0 })),
  hash: t.Optional(tHex()),
  address: t.Optional(tAddress()),
  token: t.Optional(tAddress()),
})

export const queryLeaderBoardSchema = t.Object({
  size: t.Optional(t.Number({ default: 50 })),
  page: t.Optional(t.Number({ default: 0 })),
  user: tAddress(),
})

export const volumeCronSchema = t.Object({
  chainId: t.Number(),
  start: t.String(),
  end: t.String(),
})
