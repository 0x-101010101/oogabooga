import type { RToken } from '@oogabooga/graph/tines'
import type { Address } from 'viem'

export type RateProviderData = {
  exchangeRateInQuoteDecimals: bigint
  isPeggedToBase: boolean
}

export type FactoryLHype = {
  accountant: Address
  depositor: Address
  teller: Address
  WHYPE: Address
  KHYPE: Address
  LHYPE: Address
}

export type LHypePoolState = {
  token0: RToken
  token1: RToken
  address: Address
  blockNumber: bigint
  accountantExchangeRate: bigint
  token0RateData: RateProviderData
}
