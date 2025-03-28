import { reliableFetchJson, safeErrorStr, safeResult } from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {} from '@oogabooga/graph'
import type { TwapApiSupportedChainId } from '@oogabooga/twap'
import { Address as zAddress } from 'abitype/zod'
import type { Address, Hex } from 'viem'
import { z } from 'zod'
import {} from '../src/config'
import type {
  BrahmaDeploymentParams,
  SubAccountDeploymentParams,
  SubscribeToAutomationeParams,
} from '../src/types'

logger.init('twap-e2e-logger', '', '', '')

const getChainIdConfig = (): string => 'http://localhost:89'

// to use this script make sure yu have at least 1 HONEY on mainnet
// and pace your EOA private key in env and run bun run test:e2e
// this is just a temp file and will remove before mergeing to dev
export const getUserTwapData = async (
  owner: Address,
  chainId: TwapApiSupportedChainId,
  feeToken: Address,
) => {
  const twapParams = new URLSearchParams({
    chainId: chainId.toString(),
    owner,
    feeToken,
  })
  const twapUrl = `${getChainIdConfig()}/twap/user/precompute-account?${twapParams}`
  const twapRequest = new Request(twapUrl)
  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({
      precomputedAddress: zAddress,
      feeEstimate: z.string(),
      feeEstimateSignature: z.string(),
    }),
    twapRequest,
  )
  if (twapError) {
    logger.error('Failed to get profile picture', twapError)
    return safeErrorStr(twapError.message)
  }

  return safeResult(twapResponse)
}

export const getExistingUserTwapData = async (
  owner: Address,
  chainId: TwapApiSupportedChainId,
) => {
  const twapParams = new URLSearchParams({
    chainId: chainId.toString(),
    eoa: owner,
  })
  const twapUrl = `${getChainIdConfig()}/twap/user/account?${twapParams}`
  const twapRequest = new Request(twapUrl)
  const [twapError, twapResponse] = await reliableFetchJson(
    z
      .object({
        consoleAddress: zAddress.nullish(),
        eoa: zAddress,
        chainId: z.number(),
        createdAt: z.string().nullish(),
      })
      .nullish(),
    twapRequest,
  )

  if (twapError) {
    logger.error('Failed to get user account', twapError)
    return safeErrorStr(twapError?.message! ?? 'error')
  }

  return safeResult(twapResponse)
}

export const getUserMetaData = async (params: SubAccountDeploymentParams) => {
  const queryParams: Record<string, string> = {
    eoa: params.eoa,
    chainId: params.chainId.toString(),
    feeToken: params.feeToken,
    feeEstimate: params.feeEstimate,
    inputToken: params.inputToken,
    inputAmount: params.inputAmount,
    perIterationAmount: params.perIterationAmount,
    outputToken: params.outputToken,
    outputAmount: params.outputAmount,
    precomputedAddress: params.precomputedAddress,
    metadata: JSON.stringify(params.metadata),
  }

  const twapParams = new URLSearchParams(queryParams)
  const twapUrl = `${getChainIdConfig()}/twap/generate/get-new-account-subscription-meta?${twapParams}`
  const twapRequest = new Request(twapUrl)
  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({
      signaturePayload: z.object({
        domain: z.object({
          verifyingContract: zAddress,
          chainId: z.string(),
          name: z.string(),
          salt: z.string(),
          version: z.string(),
        }),
        message: z.object({
          to: zAddress,
          baseGas: z.number(),
          data: z.string(),
          gasPrice: z.number(),
          gasToken: zAddress,
          nonce: z.number(),
          operation: z.number(),
          refundReceiver: zAddress,
          safeTxGas: z.number(),
          value: z.number(),
        }),
        primaryType: z.literal('SafeTx'),
        types: z.object({
          SafeTx: z.array(
            z.object({
              name: z.string(),
              type: z.string(),
            }),
          ),
        }),
      }),
      subAccountPolicyCommit: z.string(),
      subscriptionDraftID: z.string(),
    }),
    twapRequest,
  )
  if (twapError || !twapResponse) {
    logger.error('Failed to get profile picture', twapError)
    return safeErrorStr(twapError.message)
  }

  return safeResult(twapResponse)
}

export const getTwapDeployment = async (params: BrahmaDeploymentParams) => {
  const twapUrl = `${getChainIdConfig()}/twap/deploy/sub-account`
  const twapRequest = new Request(twapUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      eoa: params.eoa,
      chainId: params.chainId.toString(),
      feeToken: params.feeToken,
      feeEstimate: params.feeEstimate,
      inputToken: params.inputToken,
      inputAmount: params.inputAmount,
      feeEstimateSignature: params.feeEstimateSignature,
      subAccountPolicyCommit: params.subAccountPolicyCommit,
      subscriptionDraftID: params.subscriptionDraftID,
      userSignature: params.userSignature,
      metadata: JSON.stringify(params.metadata),
    }),
  })

  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({ taskId: z.string() }),
    twapRequest,
  )
  if (twapError || !twapResponse) {
    logger.error('Failed to get profile picture', twapError)
    return safeErrorStr(twapError.message)
  }

  return safeResult(twapResponse)
}
export const getAutomationSubscriptionData = async (
  params: SubscribeToAutomationeParams,
) => {
  const queryParams: Record<string, string> = {
    eoa: params.eoa,
    chainId: params.chainId.toString(),
    feeEstimate: params.feeEstimate,
    inputToken: params.inputToken,
    inputAmount: params.inputAmount,
    perIterationAmount: params.perIterationAmount,
    outputToken: params.outputToken,
    outputAmount: params.outputAmount,
    metadata: JSON.stringify(params.metadata),
    existingConsoleAddress: params.existingConsoleAddress,
  }

  const twapParams = new URLSearchParams(queryParams)
  const twapUrl = `${getChainIdConfig()}/twap/generate/get-existing-account-subscription-meta?${twapParams}`
  const twapRequest = new Request(twapUrl)

  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({ to: zAddress, data: z.string(), value: z.string() }),
    twapRequest,
  )

  if (twapError) {
    logger.error(
      'Failed to subscribe to automation with existing console',
      twapError,
    )
    return safeErrorStr(twapError.message)
  }

  return safeResult(twapResponse)
}

export const getTxIndexData = async (
  chainId: TwapApiSupportedChainId,
  txHash: Hex,
) => {
  const twapParams = new URLSearchParams({
    chainId: chainId.toString(),
    txHash,
  })
  const twapUrl = `${getChainIdConfig()}/twap/deploy/index-transaction?${twapParams}`
  const twapRequest = new Request(twapUrl)
  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({
      status: z.string(),
    }),
    twapRequest,
  )
  if (twapError) {
    logger.error('Failed to index transaction', twapError)
    return safeErrorStr(twapError.message)
  }

  return safeResult(twapResponse)
}

export const getTaskStatusData = async (
  taskId: string,
  chainId: TwapApiSupportedChainId,
) => {
  const twapParams = new URLSearchParams({
    chainId: chainId.toString(),
    taskId,
  })
  const twapUrl = `${getChainIdConfig()}/twap/deploy/status?${twapParams}`
  const twapRequest = new Request(twapUrl)
  const [twapError, twapResponse] = await reliableFetchJson(
    z.any(),
    twapRequest,
  )
  if (twapError) {
    logger.error('Failed fetch task status', twapError)
    return safeErrorStr(twapError.message)
  }

  return safeResult(twapResponse)
}
