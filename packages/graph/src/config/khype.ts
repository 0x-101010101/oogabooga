import { ChainId } from '../chain/index.js'

const KHYPE_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type KhypeChainId = (typeof KHYPE_SUPPORTED_CHAIN_IDS)[number]

export const KHYPE_STAKING_MANAGER_ADDRESS: Record<
  KhypeChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x393D0B87Ed38fc779FD9611144aE649BA6082109',
}

export const KHYPE_VALIDATOR_MANAGER_ADDRESS: Record<
  KhypeChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x4b797A93DfC3D18Cf98B7322a2b142FA8007508f',
}
