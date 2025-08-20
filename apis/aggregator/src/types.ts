import { type Static, t, tAddress, tBigIntInput } from '@oogabooga/core/elysia'
import { ChainId } from '@oogabooga/graph/chain'
import { CHAIN_ID } from './config'
import type { AggregatorAPI } from './index.ts'

export const aggregatorIds = [
  'hyperBloom',
  'liquidSwap',
  'openOcean',
  'kyberSwap',
  'oogaBooga',
  'lifi',
  'bebop',
  'gluex',
  'enso',
  'eisen',
  'hyperflow',
] as const

export type AggregatorId = (typeof aggregatorIds)[number]

export const AGGREGATORS_BY_CHAIN = {
  [ChainId.HYPER_EVM]: [
    'hyperBloom',
    'openOcean',
    'liquidSwap',
    'kyberSwap',
    'oogaBooga',
    'lifi',
    'bebop',
    'gluex',
    'enso',
    'eisen',
    'hyperflow',
  ],
  [ChainId.BERACHAIN]: ['oogaBooga'],
} as const satisfies Partial<Record<ChainId, AggregatorId[]>>

export function tAggregatorSchema(chainId: ChainId) {
  if (chainId === ChainId.HYPER_EVM) {
    const aggregators = AGGREGATORS_BY_CHAIN[chainId]
    const enumObject = Object.fromEntries(aggregators.map((agg) => [agg, agg]))
    return t.Array(t.Enum(enumObject))
  }

  throw new Error(`ChainId ${chainId} not supported`)
}

export const querySwapSchema = t.Object({
  tokenIn: tAddress(),
  tokenOut: tAddress(),
  amount: tBigIntInput({
    exclusiveMinimum: 0,
  }),
  to: t.Optional(tAddress()),
  maxSlippage: t.Numeric({ gt: 0, lte: 1, default: 0.01 }),
  aggregators: t.Optional(tAggregatorSchema(CHAIN_ID)),
})

export type QuerySwapParams = Static<typeof querySwapSchema>

export const responseSchema = t.Array(
  t.Object({
    amountIn: t.BigInt(),
    aggregator: t.String(),
    amountOut: t.BigInt(),
    simulationAmountOut: t.Optional(t.BigInt()),
    priceImpact: t.Optional(t.Number()),
    fee: t.BigInt(),
    gas: t.Optional(t.BigInt()),
    value: t.Optional(t.BigInt()),
    routerAddr: t.Optional(tAddress()),
    calldata: t.Optional(t.String()),
    status: t.String(),
  }),
)

export type ChainAggregators<T extends ChainId = ChainId> =
  T extends keyof typeof AGGREGATORS_BY_CHAIN
    ? (typeof AGGREGATORS_BY_CHAIN)[T][number]
    : never

export type AggApi = AggregatorAPI
