import type { Address, Hex } from 'viem'
import type { App } from '.'

export type SubAccountDeploymentParams = {
  eoa: Address
  chainId: number
  feeToken: Address
  feeEstimate: string
  inputToken: Address
  inputAmount: string
  perIterationAmount: string
  outputToken: string
  outputAmount: string
  metadata: Record<string, unknown>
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
  metadata?: Record<string, unknown>
}

export type SubscribeToAutomationeParams = {
  eoa: Address
  chainId: number
  feeEstimate: string
  inputToken: Address
  inputAmount: string
  perIterationAmount: string
  outputToken: string
  outputAmount: string
  metadata: Record<string, unknown>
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
