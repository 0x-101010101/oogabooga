import type { Address, Hex } from 'viem'
import type { App } from '.'

export type TwapMetadataSerialized = {
  buyToken: string
  chainId: number
  consoleAddress: string
  duration: string
  every: string
  ownerAddress: string
  slippage: number
  perIterationAmountMax: string
  perIterationAmountMin: string
  sellToken: string
  totalAmountIn: string
  totalOrderCount: number
}

export type SubAccountDeploymentParams = {
  eoa: Address
  chainId: number
  feeToken: Address
  feeEstimate: bigint
  inputToken: Address
  inputAmount: bigint
  perIterationAmount: bigint
  outputToken: string
  outputAmount: bigint
  metadata: TwapMetadataSerialized
  precomputedAddress: Address
}

export type BrahmaDeploymentParams = {
  eoa: Address
  chainId: number
  feeToken: Address
  feeEstimate: string
  inputToken: Address
  inputAmount: string
  feeEstimateSignature: Hex
  subAccountPolicyCommit: string
  subscriptionDraftID: string
  userSignature: Hex
  metadata?: TwapMetadataSerialized
}

export type SubscribeToAutomationeParams = {
  eoa: Address
  chainId: number
  feeEstimate: bigint
  inputToken: Address
  inputAmount: bigint
  perIterationAmount: bigint
  outputToken: string
  outputAmount: bigint
  metadata: TwapMetadataSerialized
  existingConsoleAddress: Address
}

export type UserWithdrawParams = {
  chainId: number
  existingConsoleAddress: Address
  eoa: Address
  subAccountAddress: Address
  consoleAddress: Address
  targetToken: Address
  allocatedToken: Address
}

export type TwapAPI = App
