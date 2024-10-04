import { t, tAddress } from '@oogabooga/utils'

export const Currency = {
  USD: 'USD',
  NATIVE: 'NATIVE',
} as const

export type Currency = (typeof Currency)[keyof typeof Currency]

export const allPricesSchema = t.Object({
  currency: t.Optional(t.Enum(Currency, { default: 'USD' })),
  oldPrices: t.Optional(t.Boolean({ default: false })),
})

export const singleAddressSchema = t.Object({
  currency: t.Optional(t.Enum(Currency, { default: Currency.USD })),
  oldPrices: t.Boolean({ default: false }),
  reasoning: t.Boolean({ default: false }),
})

export const paramPriceSchema = t.Object({
  chainId: t.Numeric({ default: 80084 }),
  address: tAddress(),
})
