import { getSourceChainConfig } from '@oogabooga/config-manager'
import { safeError, safeResult, safeTry } from '@oogabooga/core'
import type { TwapApiSupportedChainId } from '@oogabooga/twap'
import { type Address, parseAbiItem } from 'viem'
import {
  BOOGA_THRESHOLD,
  NODE_ENV,
  OVERRIDE_TOKEN_GATE,
  clientMap,
} from '../config'

const bOogaBalanceAbi = [
  parseAbiItem(
    'function getBOogaBalance(address userAddress) view returns (uint256 allocatedAmount, uint256 redeemingAmount)',
  ),
]

export async function getBoogaBalance(
  user: Address,
  chainId: TwapApiSupportedChainId,
) {
  const client = clientMap[chainId].client
  const [err, baseBalance] = await safeTry(
    client.readContract({
      abi: bOogaBalanceAbi,
      address: getSourceChainConfig(chainId, NODE_ENV).oogaStakedTokenAddress,
      functionName: 'getBOogaBalance',
      args: [user],
    }),
  )
  return err ? safeError(err) : safeResult(baseBalance[0])
}

export const checkBoogaBalanceThreshold = async (
  eoa: Address,
  chainId: TwapApiSupportedChainId,
) => {
  const [balanceError, boogaBalance] = await getBoogaBalance(eoa, chainId)

  if (balanceError) {
    return safeError(balanceError)
  }
  if (OVERRIDE_TOKEN_GATE) return safeResult(true)
  return safeResult(boogaBalance >= BOOGA_THRESHOLD)
}
