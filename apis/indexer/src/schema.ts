import { tAddress, tHex } from '@oogabooga/core'
import { t } from '@oogabooga/core/elysia'
import { Currency } from '@oogabooga/router-api/src/handlers/price/schema'
import { TimeUnit } from './types'

export const APYParamsSchema = t.Object({
  address: tAddress(),
})

export const timeBasedVolumeAnalyticsQuerySchema = t.Object({
  interval: t.Enum(TimeUnit),
  currency: t.Optional(t.Enum(Currency, { default: Currency.USD })),
})

export const volumeAnalyticsSchema = t.Object({
  currency: t.Optional(t.Enum(Currency, { default: Currency.USD })),
})

export const timeBasedAnalyticsQuerySchema = t.Object({
  interval: t.Enum(TimeUnit, { default: TimeUnit.Day }),
})

export const transactionHistoryQuerySchema = t.Object({
  size: t.Optional(t.Number({ default: 10 })),
  page: t.Optional(t.Number({ default: 0 })),
  hash: t.Optional(tHex()),
  address: t.Optional(tAddress()),
})
