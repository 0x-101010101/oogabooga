import {
  type GaslessRequestData,
  type GaslessRequestDataWithFee,
  type GaslessRequestPayload,
  type PermitData,
  type RelayPayload,
  isValidGaslessRequestSignature,
  isValidPermitSignature,
  tradeDataResultSchema,
} from '@oogabooga/utils'
import * as Sentry from '@sentry/bun'
import type { Address } from 'viem'
import { GaslessForwarderAbi } from '~/abi/GaslessForwarder.ts'
import { account, walletClient } from '~/chainClient.ts'
import {
  CHAIN_ID,
  FORWARDER_ADDRESS,
  NATIVE_ADDRESS,
  ROUTER_SERVER,
} from '~/config.ts'
import { InvalidGaslessRequestSignature } from '~/error/InvalidGaslessRequestSignature.ts'
import { InvalidPermitSignature } from '~/error/InvalidPermitSignature.ts'
import {
  gaslessRequestPayloadGaslessRequestDataMapper,
  permitPayloadPermitDataMapper,
} from '~/utils.ts'

export async function submitGaslessTransaction(
  gaslessRequest: GaslessRequestPayload,
) {
  const isGaslessRequestValid = isValidGaslessRequestSignature(gaslessRequest)

  if (!isGaslessRequestValid) {
    throw new InvalidGaslessRequestSignature()
  }

  const gaslessRequestData =
    gaslessRequestPayloadGaslessRequestDataMapper(gaslessRequest)

  const networkFee = await computeTransactionCostInTokenIn(gaslessRequestData)

  if (networkFee >= gaslessRequestData.amountIn) {
    throw new Error('Insufficient funds')
  }

  const gaslessRequestDataWithFee: GaslessRequestDataWithFee = {
    ...gaslessRequestData,
    networkFee,
  }

  // TODO uncomment once V2 is used - fails due to precompiled contracts
  // const { request } = await publicClient.simulateContract({
  //   account,
  //   address: FORWARDER_ADDRESS,
  //   abi: GaslessForwarderAbi,
  //   functionName: 'execute',
  //   args: [gaslessRequestDataParameter],
  // });
  //
  // return walletClient.writeContract(request);

  return walletClient.writeContract({
    account,
    address: FORWARDER_ADDRESS,
    abi: GaslessForwarderAbi,
    functionName: 'execute',
    args: [gaslessRequestDataWithFee],
  })
}

export async function submitGaslessTransactionWithPermit({
  gaslessRequest,
  permit,
}: Required<RelayPayload>) {
  const [isPermitValid, isGaslessRequestValid] = await Promise.all([
    isValidPermitSignature(permit),
    isValidGaslessRequestSignature(gaslessRequest),
  ])

  if (!isPermitValid) {
    throw new InvalidPermitSignature()
  }

  if (!isGaslessRequestValid) {
    throw new InvalidGaslessRequestSignature()
  }

  const gaslessRequestData =
    gaslessRequestPayloadGaslessRequestDataMapper(gaslessRequest)

  const permitData = permitPayloadPermitDataMapper(permit)

  const networkFee = await computeTransactionCostInTokenIn(
    gaslessRequestData,
    permitData,
  )

  if (networkFee >= gaslessRequestData.amountIn) {
    throw new Error('Insufficient funds')
  }

  const gaslessRequestDataWithFee: GaslessRequestDataWithFee = {
    ...gaslessRequestData,
    networkFee,
  }

  // TODO uncomment once V2 is used - fails due to precompiled contracts
  // const { request } = await publicClient.simulateContract({
  //   account,
  //   address: FORWARDER_ADDRESS,
  //   abi: GaslessForwarderAbi,
  //   functionName: 'executeWithPermit',
  //   args: [
  //     gaslessRequestDataParameter,
  //     { ...permitData.permit, deadline, value },
  //   ],
  // })
  //
  // return walletClient.writeContract(request);

  return walletClient.writeContract({
    account,
    address: FORWARDER_ADDRESS,
    abi: GaslessForwarderAbi,
    functionName: 'executeWithPermit',
    args: [gaslessRequestDataWithFee, permitData],
  })
}

const computeTransactionCostInTokenIn = async (
  gaslessRequestData: GaslessRequestData,
  _permitData?: PermitData,
): Promise<bigint> => {
  const gas = BigInt(322910) // TODO This is a temporary fix until we switch to Bartio, uncomment once switched
  // const argWithFees = {
  //   ...gaslessRequestData,
  //   networkFee: gaslessRequestData.amountIn / BigInt(10),
  // }

  // if (permitData) {
  //   gas = await publicClient.estimateContractGas({
  //     account,
  //     address: FORWARDER_ADDRESS,
  //     abi: GaslessForwarderAbi,
  //     functionName: 'executeWithPermit',
  //     args: [argWithFees, permitData],
  //   })
  // } else {
  //   gas = await publicClient.estimateContractGas({
  //     account,
  //     address: FORWARDER_ADDRESS,
  //     abi: GaslessForwarderAbi,
  //     functionName: 'execute',
  //     args: [argWithFees],
  //   })
  // }

  const { normalizedSwapPrice, floatingPointExponent, status } =
    await getTokenInToNativeRate(
      gaslessRequestData.tokenIn,
      gaslessRequestData.amountIn,
    )
  if (status === 'error') {
    throw new Error('Failed to get price for token')
  }

  return (gas * BigInt(floatingPointExponent)) / BigInt(normalizedSwapPrice)
}

const getTokenInToNativeRate = async (token: Address, amount: bigint) => {
  try {
    const url = `${ROUTER_SERVER}/swap/v4/${CHAIN_ID}`
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tokenIn: token,
        tokenOut: NATIVE_ADDRESS,
        amount: amount.toString(),
        slippage: 0.01,
        isGaslessTx: false,
      }),
    })

    const responseData = await response.json()
    const data = tradeDataResultSchema.safeParse(responseData)
    if (data.success) {
      const floatingPointExponent =
        10 ** (data.data.primaryPrice.toString().split('.')[1]?.length || 0)
      const normalizedSwapPrice = floatingPointExponent * data.data.primaryPrice

      return {
        normalizedSwapPrice,
        floatingPointExponent,
        status: 'success',
      }
    }

    return {
      status: 'error',
      floatingPointExponent: 1,
      normalizedSwapPrice: 0,
    }
  } catch (e) {
    Sentry.captureException(e)
    console.error(e)
    return {
      status: 'error',
      floatingPointExponent: 1,
      normalizedSwapPrice: 0,
    }
  }
}
