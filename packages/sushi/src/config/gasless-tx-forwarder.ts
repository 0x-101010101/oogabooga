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
  [ChainId.BERACHAIN_ARTIO]: '0x172afd98b57be11eE13239Ca3c23f99085B20f7d',
} as const
