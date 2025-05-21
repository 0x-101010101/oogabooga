import {
  reliableFetchJson,
  safeErrorStr,
  safeResult,
  safeTry,
} from '@oogabooga/core'
import { logger } from '@oogabooga/core/logger'
import {} from '@oogabooga/graph'
import type { TwapApiSupportedChainId } from '@oogabooga/twap'
import { Address as zAddress } from 'abitype/zod'
import type { Hex, PublicClient, TransactionRequest, WalletClient } from 'viem'
import { type Address, encodeFunctionData, parseAbiItem } from 'viem'
import { berachain } from 'viem/chains'
import { z } from 'zod'
import {} from '../src/config'
import type {
  BrahmaDeploymentParams,
  SubAccountDeploymentParams,
  SubscribeToAutomationeParams,
} from '../src/types'

export const getTransferEncodedData = (address: Address, amount: bigint) =>
  encodeFunctionData({
    abi: [parseAbiItem('function transfer(address to,uint256 amount) public')],
    functionName: 'transfer',
    args: [address, amount],
  })

export const getTransferAbi = (address: Address, amount: bigint) =>
  ({
    abi: [parseAbiItem('function transfer(address to,uint256 amount) public')],
    functionName: 'transfer',
    args: [address, amount],
  }) as const

const getChainIdConfig = (): string => 'http://localhost:89'

export const getUserTwapAccountData = async (
  owner: Address,
  chainId: TwapApiSupportedChainId,
  feeToken: Address,
) => {
  const twapParams = new URLSearchParams({
    chainId: chainId.toString(),
    owner,
    feeToken,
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
        precomputedAddress: zAddress,
        feeEstimate: z.string(),
        feeEstimateSignature: z.string(),
        boogaBalance: z.string(),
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
    feeEstimate: params.feeEstimate.toString(),
    inputToken: params.inputToken,
    inputAmount: params.inputAmount.toString(),
    perIterationAmount: params.perIterationAmount.toString(),
    outputToken: params.outputToken,
    outputAmount: params.outputAmount.toString(),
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
      chainId: params.chainId,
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
    z.object({ taskId: z.string().nullable(), error: z.string().nullable() }),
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
    feeEstimate: params.feeEstimate.toString(),
    inputToken: params.inputToken,
    inputAmount: params.inputAmount.toString(),
    perIterationAmount: params.perIterationAmount.toString(),
    outputToken: params.outputToken,
    outputAmount: params.outputAmount.toString(),
    metadata: JSON.stringify(params.metadata),
    existingConsoleAddress: params.existingConsoleAddress,
  }

  const twapParams = new URLSearchParams(queryParams)
  const twapUrl = `${getChainIdConfig()}/twap/generate/get-existing-account-subscription-meta?${twapParams}`
  const twapRequest = new Request(twapUrl)

  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({
      to: z.string(),
      data: z.string(),
      value: z.string(),
    }),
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
  const twapUrl = `${getChainIdConfig()}/twap/deploy/index-transaction`
  const twapRequest = new Request(twapUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chainId,
      txHash,
    }),
  })
  const [twapError, twapResponse] = await reliableFetchJson(
    z.object({
      isIndexed: z.boolean(),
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

export const transferToSubAccount = async (
  signer: WalletClient,
  client: PublicClient,
  tokenAddress: Address,
  precomputedAddress: Address,
  amount: bigint,
  feeEstimate: string,
) => {
  if (!signer.account) return safeErrorStr('account is undefined')
  const totalAmount = amount + BigInt(feeEstimate)

  const simulation = await client.simulateContract({
    address: tokenAddress,
    account: signer.account,
    ...getTransferAbi(precomputedAddress, totalAmount),
  })
  if (!simulation) return safeErrorStr('simulation failed')

  const tradeMeta = await signer.prepareTransactionRequest({
    to: tokenAddress,
    data: getTransferEncodedData(precomputedAddress, totalAmount),
    chain: berachain,
    gas: simulation.request.gas,
    account: signer.account,
  })

  const txnHash = await signer.sendTransaction({ ...tradeMeta })
  const receipt = await client.waitForTransactionReceipt({
    hash: txnHash,
    confirmations: 1,
  })

  if (!receipt) return safeErrorStr('Failed to execute transaction')
  return safeResult(receipt)
}

export const executeBrahmaTxRequest = async (
  signer: WalletClient,
  client: PublicClient,
  transactionData: TransactionRequest,
) => {
  if (!signer.account) return safeErrorStr('account is undefined')

  // simulation doesnt exist on drpc so using estiate gas
  const [simError, gas] = await safeTry(
    client.estimateGas({
      account: signer.account.address,
      to: transactionData.to,
      data: transactionData.data as Hex,
    }),
  )
  if (simError) return safeErrorStr(simError.message)
  const tradeMeta = await signer.prepareTransactionRequest({
    to: transactionData.to,
    data: transactionData.data as Hex,
    value: BigInt(transactionData.value ?? 0),
    chain: berachain,
    account: signer.account,
    gas,
  })

  const [txError, txnHash] = await safeTry(
    signer.sendTransaction({ ...tradeMeta }),
  )

  if (txError) return safeErrorStr(txError.message)
  const receipt = await client.waitForTransactionReceipt({
    hash: txnHash,
    confirmations: 1,
  })

  if (!receipt) return safeErrorStr('Failed to execute transaction')
  return safeResult(receipt)
}

export const signAutomationDeployment = async (
  signer: WalletClient,
  data: any,
) => {
  if (!signer.account) return safeErrorStr('account is undefined')
  const { signaturePayload } = data

  const signature = await signer.signTypedData({
    account: signer.account,
    domain: {
      verifyingContract: signaturePayload.domain.verifyingContract,
      chainId: Number(signaturePayload.domain.chainId),
    },
    types: signaturePayload.types,
    primaryType: signaturePayload.primaryType,
    message: signaturePayload.message,
  })

  if (!signature) {
    return safeErrorStr('User rejected the signature request')
  }
  return safeResult(signature)
}
