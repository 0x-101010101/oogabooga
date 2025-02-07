import { ChainId } from '../chain'

const OB_AIRDROP_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_BARTIO,
  ChainId.BERACHAIN_CARTIO,
  ChainId.BERACHAIN,
] as const

export type OBAridropChainId = (typeof OB_AIRDROP_SUPPORTED_CHAIN_IDS)[number]

export const isOBExecutorSupportedChainId = (
  chainId: number,
): chainId is OBAridropChainId =>
  OB_AIRDROP_SUPPORTED_CHAIN_IDS.includes(chainId as OBAridropChainId)

export const OB_AIRDROP_ADDRESS: Record<OBAridropChainId, `0x${string}`> = {
  [ChainId.BERACHAIN_BARTIO]: '0x98e5790DB0895546C36cCfA50635850B2D279FB5',
  [ChainId.BERACHAIN_CARTIO]: '0x98e5790DB0895546C36cCfA50635850B2D279FB5',
  [ChainId.BERACHAIN]: '0x98e5790DB0895546C36cCfA50635850B2D279FB5',
} as const
