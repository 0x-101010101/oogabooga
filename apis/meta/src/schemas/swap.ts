import { type Static, t, tAddress, tBigIntInput } from '@oogabooga/core/elysia'
import { ChainId } from '@oogabooga/graph/chain'
import { AGGREGATORS_BY_CHAIN } from '@oogabooga/meta/types'
import { CHAIN_ID } from '../config'

export function tAggregatorSchema(
  chainId: ChainId,
  options?: { description?: string; example?: string[] },
) {
  if (chainId === ChainId.HYPER_EVM) {
    const aggregators = AGGREGATORS_BY_CHAIN[chainId]
    const enumObject = Object.fromEntries(aggregators.map((agg) => [agg, agg]))
    return t.Array(t.Enum(enumObject), {
      description: options?.description,
      example: options?.example,
    })
  }

  throw new Error(`ChainId ${chainId} not supported`)
}

export const querySwapSchema = t.Object({
  tokenIn: tAddress({
    description: 'The tokenIn address',
    example: '0xb8ce59fc3717ada4c02eadf9682a9e934f625ebb',
  }),
  tokenOut: tAddress({
    description: 'The tokenOut address',
    example: '0x0000000000000000000000000000000000000000',
  }),
  amount: tBigIntInput({
    exclusiveMinimum: 0,
    description: 'The amount of tokenIn used in the swap',
    example: '100000',
  }),
  to: t.Optional(
    tAddress({
      description: 'The address to send the output to',
      example: '0x009aB009A009Ab009A009aB009a009ab009A009a',
    }),
  ),
  maxSlippage: t.Numeric({
    minimum: 0,
    maximum: 1,
    default: 0.01,
    description:
      'The maximum slippage allowed in the swap as a decimal fraction, for example 0.005 for 0.5% slippage. 0 < maxSlippage < 1',
    example: 0.01,
  }),
  aggregators: t.Optional(
    tAggregatorSchema(CHAIN_ID, {
      description: 'The aggregators to use in the swap',
      example: [
        'oogaBooga',
        'hyperBloom',
        'hyperflow',
        'enso',
        'eisen',
        'bebop',
        'gluex',
        'lifi',
        'kyberSwap',
        'liquidSwap',
        'openOcean',
        'nordstern',
      ],
    }),
  ),
  aggregatorsBlacklist: t.Optional(
    tAggregatorSchema(CHAIN_ID, {
      description: 'The aggregators to not use in the swap',
      example: ['hyperBloom', 'openOcean', 'liquidSwap', 'kyberSwap'],
    }),
  ),
  simulate: t.Optional(
    t.Boolean({
      description: 'Whether to simulate the quotes',
      example: true,
    }),
  ),
  referralCode: t.Optional(
    t.Numeric({
      description: 'The referral code to use in the swap',
      example: 1234567890,
    }),
  ),
})

export type QuerySwapParams = Static<typeof querySwapSchema>

export const errorResponseSchema = t.Object({
  status: t.Literal('error'),
  error: t.String({
    description: 'The error message if the swap failed',
    example: 'Insufficient balance',
  }),
})

// Array of successful responses
export const responseSchema = t.Array(
  t.Object({
    amountIn: t.BigInt({
      description: 'The amount of tokenIn used in the swap',
      example: '100000',
    }),
    aggregator: t.String({
      description: 'The aggregator used in the swap',
      example: 'oogaBooga',
    }),
    amountOut: t.BigInt({
      description:
        'The amount of tokenOut quoted by the dex-aggregator provider',
      example: '2450337340878051',
    }),
    minAmountOut: t.BigInt({
      description:
        'The minimum amount of tokenOut that will be received in the swap calculated from the simulationAmountOut and maxSlippage provided',
      example: '2450337340878051',
    }),
    simulationAmountOut: t.Optional(
      t.BigInt({
        description:
          'The amount of tokenOut received in the on-chain simulation and encoded in the transaction',
        example: '2450337340878051',
      }),
    ),
    priceImpact: t.Nullable(
      t.Number({
        description:
          'The price impact of the swap, in basis points, for example 0.0004 for 0.04%',
        example: -0.0004537756539829,
      }),
    ),
    fee: t.BigInt({
      description: 'The fee paid in the swap denominated in outputToken wei',
      example: '100000',
    }),
    gas: t.Optional(
      t.BigInt({
        description: 'The gas used in the swap',
        example: '358339',
      }),
    ),
    value: t.BigInt({
      description: 'The value sent in the swap',
      example: '0',
    }),
    routerAddr: t.Optional(
      tAddress({
        description:
          'The router address used in the swap. Only shown if recipient is provided',
        example: '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411',
      }),
    ),
    calldata: t.Optional(
      t.String({
        description:
          'The calldata used in the swap. Only shown if recipient is provided',
        example: '0x1234567890123456789012345678901234567890',
      }),
    ),
    status: t.Literal('Success', {
      description: 'The status of the swap',
      example: 'Success',
    }),
  }),
)
