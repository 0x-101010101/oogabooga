import { ChainId } from '../chain'

export const GASLESS_TX_FORWARDER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
] as const
export type GaslessTxForwarderChainId =
  (typeof GASLESS_TX_FORWARDER_SUPPORTED_CHAIN_IDS)[number]
export const GASLESS_TX_FORWARDER_ADDRESS: Record<
  GaslessTxForwarderChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_ARTIO]: '0x09b90b5bb87480dcf63f6e8784a3c09dfc9e0b6e',
} as const
