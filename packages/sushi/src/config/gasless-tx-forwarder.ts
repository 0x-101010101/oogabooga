import { ChainId } from '../chain'

export const GASLESS_TX_FORWARDER_SUPPORTED_CHAIN_IDS = [
  ChainId.BERACHAIN_ARTIO,
  ChainId.BERACHAIN_BARTIO,
] as const
export type GaslessTxForwarderChainId =
  (typeof GASLESS_TX_FORWARDER_SUPPORTED_CHAIN_IDS)[number]
export const GASLESS_TX_FORWARDER_ADDRESS: Record<
  GaslessTxForwarderChainId,
  `0x${string}`
> = {
  [ChainId.BERACHAIN_ARTIO]: '0xACA3a848C611640a67Fdd20134cc566b8620158C',
  [ChainId.BERACHAIN_BARTIO]: '0x7A91db775106f8B4401F35AC6E3C79ec50C58E57',
} as const
