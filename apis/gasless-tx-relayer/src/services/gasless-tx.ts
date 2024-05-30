import type { Address, Hex } from 'viem'
import { MinimalForwarderAbi } from '~/abi/MinimalForwarder.ts'
import { account, publicClient, walletClient } from '~/chainClient.ts'
import { FORWARDER_ADDRESS } from '~/config.ts'

export async function submitGaslessTransaction({
  from,
  to,
  data,
  signature,
  value,
  gas,
  deadline,
}: {
  from: Address
  to: Address
  data: Hex
  signature: Hex
  value: bigint
  gas: bigint
  deadline: number
}) {
  const { request } = await publicClient.simulateContract({
    account,
    address: FORWARDER_ADDRESS,
    abi: MinimalForwarderAbi,
    functionName: 'execute',
    args: [{ from, to, value, gas, deadline, data, signature }],
  })

  return walletClient.writeContract(request)
}
