import { zBigInt } from '@oogabooga/core'
import { t, tAddress, tBigIntInput, tHex } from '@oogabooga/core/elysia'
import { z } from '@oogabooga/core/zod'

export const userAccountSchema = t.Object({
  owner: tAddress(),
  chainId: t.Number(),
  feeToken: tAddress(),
})

export const userAutomationsSchema = t.Object({
  registryId: t.String(),
  status: t.Number({ default: 0 }),
  eoa: tAddress(),
})

export const userTradesSchema = t.Object({
  subscriptionId: t.String(),
})

export const deploymentStatusSchema = t.Object({
  taskId: t.String(),
  chainId: t.Number(),
})

export const indexTransactionSchema = t.Object({
  txHash: t.String(),
  chainId: t.Number(),
})

export const userSubAccountSchema = t.Object({
  eoa: tAddress(),
  chainId: t.Number(),
  feeToken: tAddress(),
  feeEstimate: tBigIntInput({ exclusiveMinimum: 0 }),
  inputToken: tAddress(),
  inputAmount: tBigIntInput({ exclusiveMinimum: 0 }),
  perIterationAmount: tBigIntInput({ exclusiveMinimum: 0 }),
  outputToken: t.String(),
  outputAmount: tBigIntInput({ exclusiveMinimum: 0 }),
  metadata: t.String(),
  precomputedAddress: tAddress(),
})

export const brahmaDeploymentParamsSchema = t.Object({
  eoa: tAddress(),
  chainId: t.Number(),
  feeToken: tAddress(),
  feeEstimate: t.String(),
  inputToken: tAddress(),
  inputAmount: t.String(),
  feeEstimateSignature: tHex(),
  subAccountPolicyCommit: t.String(),
  subscriptionDraftID: t.String(),
  userSignature: tHex(),
})

export const subscribeToAutomationSchema = t.Object({
  eoa: tAddress(),
  chainId: t.Number(),
  feeEstimate: tBigIntInput({ exclusiveMinimum: 0 }),
  inputToken: tAddress(),
  inputAmount: tBigIntInput({ exclusiveMinimum: 0 }),
  perIterationAmount: tBigIntInput({ exclusiveMinimum: 0 }),
  outputToken: t.String(),
  outputAmount: tBigIntInput({ exclusiveMinimum: 0 }),
  metadata: t.String(),
  existingConsoleAddress: tAddress(),
})

export const userCancellationSchema = t.Object({
  chainId: t.Number(),
  existingConsoleAddress: tAddress(),
  eoa: tAddress(),
  subAccountAddress: tAddress(),
  consoleAddress: tAddress(),
  targetToken: tAddress(),
  allocatedToken: tAddress(),
})

export const userWithdrawSchema = t.Object({
  chainId: t.Number(),
  eoa: tAddress(),
  token: tAddress(),
  consoleAddress: tAddress(),
  amount: t.String(),
})

export const TwapMetadataSchema = z.object({
  buyToken: z.string(),
  chainId: z.number().int(),
  consoleAddress: z.string(),
  duration: z.string(),
  every: z.string(),
  ownerAddress: z.string(),
  slippage: z.number(),
  perIterationAmountMax: zBigInt,
  perIterationAmountMin: zBigInt,
  sellToken: z.string(),
  totalAmountIn: zBigInt,
  totalOrderCount: z.number(),
})
export const OptionalTwapMetadataSchema = TwapMetadataSchema.optional()

export type TwapMetadata = z.infer<typeof TwapMetadataSchema>
export type OptionalTwapMetadata = z.infer<typeof OptionalTwapMetadataSchema>
