import type { Address } from 'viem'
import { ChainId } from '../chain/index.js'

const BROWNFI_V2_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN,
  ChainId.HYPER_EVM,
  ChainId.MONAD,
] as const

export type BrownFiV2ChainId = (typeof BROWNFI_V2_SUPPORTED_CHAIN_IDS)[number]

export const BROWNFI_FACTORY_V2_ADDRESS: Record<BrownFiV2ChainId, Address> = {
  [ChainId.BERACHAIN]: '0x43AB776770cC5c739adDf318Af712DD40918C42d',
  [ChainId.HYPER_EVM]: '0x3240853b71c89209ea8764CDDfA3b81766553E55',
  [ChainId.MONAD]: '0x68bc42F886ddf6a4b0B90a9496493dA1f8304536',
}

export const BROWNFI_ROUTER_V2_ADDRESS: Record<BrownFiV2ChainId, Address> = {
  [ChainId.BERACHAIN]: '0x3F0bBeEdEa5E5F63a14cBdA82718d4f25501fBeA',
  [ChainId.HYPER_EVM]: '0x0A461D280891167Ee8391f4F0c03EECaa39ae632',
  [ChainId.MONAD]: '0xD3F729D909a7E84669A35c3F25b37b4AC3487784',
}

export function isSupportedBrownFiV2Chainid(
  chainId: number,
): chainId is BrownFiV2ChainId {
  return BROWNFI_V2_SUPPORTED_CHAIN_IDS.includes(chainId as BrownFiV2ChainId)
}
