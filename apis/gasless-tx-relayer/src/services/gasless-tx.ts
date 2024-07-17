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
import { GASLESS_TX_FORWARDER_ADDRESS } from 'sushi/config'
import type { Address } from 'viem'
import { GaslessForwarderAbi } from '~/abi/GaslessForwarder.ts'
import { account, walletClient } from '~/chainClient.ts'
import { CHAIN_ID, NATIVE_ADDRESS, ROUTER_SERVER } from '~/config.ts'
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

  if (networkFee >= gaslessRequestData.amountOutMin) {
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
    address: GASLESS_TX_FORWARDER_ADDRESS[CHAIN_ID],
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

  if (networkFee >= gaslessRequestData.amountOutMin) {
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
    address: GASLESS_TX_FORWARDER_ADDRESS[CHAIN_ID],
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
  return getNativeAmountForToken(
    gaslessRequestData.tokenOut,
    gaslessRequestData.amountOutMin,
    gas,
  )
}

// TODO this strategy shall be replaced by a BUY operation once supported
const getNativeAmountForToken = async (
  token: Address,
  inputTokenAmount: bigint,
  nativeTokenAmount: bigint,
) => {
  if (token === NATIVE_ADDRESS) {
    return nativeTokenAmount
  }

  const url = `${ROUTER_SERVER}/swap/v4/${CHAIN_ID}`
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      tokenIn: token,
      tokenOut: NATIVE_ADDRESS,
      amount: inputTokenAmount.toString(),
      slippage: 0.01,
      isGaslessTx: false,
    }),
  })

  const responseData = await response.json()
  const { status, assumedAmountOut } = tradeDataResultSchema.parse(responseData)
  if (status !== 'Success') {
    throw new Error('Swap call failed')
  }

  return (nativeTokenAmount * inputTokenAmount) / BigInt(assumedAmountOut)
}
