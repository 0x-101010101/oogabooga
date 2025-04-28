import { baseConfigs } from '@oogabooga/config-manager'
import { safeError, safeResult, safeTry } from '@oogabooga/core'
import type { TwapApiSupportedChainId } from '@oogabooga/twap'
import { type Address, erc20Abi } from 'viem'
import { NODE_ENV, clientMap } from '../config'

export async function getBoogaBalance(
  user: Address,
  chainId: TwapApiSupportedChainId,
) {
  const client = clientMap[chainId].client
  const [err, baseBalance] = await safeTry(
    client.readContract({
      abi: erc20Abi,
      address: baseConfigs[NODE_ENV][chainId].oogaStakedTokenAddress,
      functionName: 'balanceOf',
      args: [user],
    }),
  )
  return err ? safeError(err) : safeResult(baseBalance)
}
