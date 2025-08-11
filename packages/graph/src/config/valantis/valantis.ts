import { ChainId } from '../../chain/index.js'

const VALANTIS_SUPPORTED_CHAIN_IDS = [ChainId.HYPER_EVM] as const

export type ValantisV2ChainId = (typeof VALANTIS_SUPPORTED_CHAIN_IDS)[number]

export const VALANTIS_STEX_SOVERIGN_POOL_ADDRESS: Record<
  ValantisV2ChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x5365b6ef09253c7abc0a9286ec578a9f4b413b7d',
}

export const VALANTIS_STEX_AMM_ADDRESS: Record<
  ValantisV2ChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x39694eFF3b02248929120c73F90347013Aec834d',
}

export const VALANTIS_WITHDRAWAL_MODULE_ADDRESS: Record<
  ValantisV2ChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x69e487aA3132708d08a979b2d07c5119Bb77F698',
}

export const VALANTIS_SWAP_FEE_MODULE_ADDRESS: Record<
  ValantisV2ChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x75d85d081E189F72d5C189e94d1c2cc0026AFB70',
}

export const VALANTIS_STAKING_MANAGER_ADDRESS: Record<
  ValantisV2ChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x393D0B87Ed38fc779FD9611144aE649BA6082109',
}

export const VALANTIS_VALIDATOR_MANAGER_ADDRESS: Record<
  ValantisV2ChainId,
  `0x${string}`
> = {
  [ChainId.HYPER_EVM]: '0x4b797A93DfC3D18Cf98B7322a2b142FA8007508f',
}
