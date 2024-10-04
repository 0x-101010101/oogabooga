import { Currency } from '@oogabooga/router-api/src/handlers/price/schema'
import { t, tAddress } from '@oogabooga/utils'
import { allowedTimeUnits } from './types'

export const APYParamsSchema = t.Object({
  address: tAddress(),
})

export const timeBasedVolumeAnalyticsQuerySchema = t.Object({
  interval: t.Union(allowedTimeUnits.map((unit) => t.Literal(unit))),
  currency: t.Optional(t.Enum(Currency, { default: Currency.USD })),
})

export const volumeAnalyticsSchema = t.Object({
  currency: t.Optional(t.Enum(Currency, { default: Currency.USD })),
})

export const timeBasedAnalyticsQuerySchema = t.Object({
  interval: t.Union(allowedTimeUnits.map((unit) => t.Literal(unit))),
})
