import { safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import type { Address, TransferCalldataResponse } from 'brahma-console-kit'
import type { Hex, PublicClient, WalletClient } from 'viem'
import type { TransactionRequest } from 'viem'
import { berachain } from 'viem/chains'
import { getTransferAbi, getTransferEncodedData } from './twap.abi'

export abstract class OBTwapUserActions {
  public static async transferToSubAccount(
    signer: WalletClient,
    client: PublicClient,
    tokenAddress: Address,
    precomputedAddress: Address,
    amount: bigint,
    feeEstimate: string,
  ) {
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

  public static async executeBrahmaTxRequest(
    signer: WalletClient,
    client: PublicClient,
    transactionData: TransactionRequest,
  ) {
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

  public static async signAutomationDeployment(
    signer: WalletClient,
    data: TransferCalldataResponse,
  ) {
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
}
