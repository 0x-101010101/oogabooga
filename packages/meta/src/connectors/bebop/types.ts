import { zBigInt, zHex } from '@oogabooga/core'
import { z, zAddress } from '@oogabooga/core/zod'
import { ChainId } from '@oogabooga/graph/chain'
import type { Address } from 'viem'

export const NATIVE_TOKEN_ADDRESS =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' satisfies Address

export const bebopQuoteResponseSchema = z.union([
  z.object({
    requestId: z.string(),
    type: z.string(),
    status: z.string(),
    quoteId: z.string(),
    chainId: z.number(),
    approvalType: z.string(),
    nativeToken: z.string(),
    taker: zAddress,
    receiver: zAddress,
    expiry: z.number(),
    slippage: z.number(),
    gasFee: z.object({
      native: z.string(),
      usd: z.number(),
    }),
    buyTokens: z.record(
      zAddress,
      z.object({
        amount: zBigInt,
        decimals: z.number(),
        priceUsd: z.number(),
        symbol: z.string(),
        minimumAmount: zBigInt,
        price: z.number(),
        priceBeforeFee: z.number(),
        amountBeforeFee: zBigInt,
        deltaFromExpected: z.number(),
      }),
    ),
    sellTokens: z.record(
      zAddress,
      z.object({
        amount: zBigInt,
        decimals: z.number(),
        priceUsd: z.number(),
        symbol: z.string(),
        price: z.number(),
        priceBeforeFee: z.number(),
      }),
    ),
    settlementAddress: zAddress,
    approvalTarget: zAddress,
    requiredSignatures: z.array(z.any()),
    priceImpact: z.number(),
    warnings: z.array(z.any()),
    tx: z.object({
      to: zAddress,
      value: zBigInt,
      data: zHex,
      from: zAddress,
      gas: zBigInt,
      gasPrice: z.number(),
    }),
    makers: z.array(z.string()),
    toSign: z.object({
      partner_id: z.number(),
      expiry: z.number(),
      taker_address: zAddress,
      maker_address: zAddress,
      maker_nonce: z.string(),
      taker_token: zAddress,
      maker_token: zAddress,
      taker_amount: zBigInt,
      maker_amount: zBigInt,
      receiver: zAddress,
      packed_commands: z.string(),
    }),
    onchainOrderType: z.string(),
    partialFillOffset: z.number(),
  }),
  z.object({
    error: z.object({
      errorCode: z.number(),
      message: z.string(),
      requestId: z.string(),
    }),
  }),
])

export type BebopResponse = z.infer<typeof bebopQuoteResponseSchema>
export type BebopSuccessResponse = Extract<BebopResponse, { tx: unknown }>

export const BEBOP_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const
export type BebopSupportedChainId = (typeof BEBOP_SUPPORTED_CHAIN_IDS)[number]
