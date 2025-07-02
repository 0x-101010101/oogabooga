import { hyperEvm } from '@oogabooga/core'
import { http, type Chain, type PublicClientConfig, type Transport } from 'viem'
import { berachain, berachainBepolia } from 'viem/chains'
import { ChainId, type TestnetChainId } from '../chain/index.js'

export type PublicClientConfigChainIds = Exclude<ChainId, TestnetChainId>

const publicTransports = {
  [ChainId.BERACHAIN]: http(berachain.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_BEPOLIA]: http(berachainBepolia.rpcUrls.default.http[0]),
  [ChainId.HYPER_EVM]: http(hyperEvm.rpcUrls.default.http[0]),
} as const satisfies Record<ChainId, Transport>

export const publicChains = [
  berachain,
  berachainBepolia,
  hyperEvm,
] as const satisfies Readonly<Chain[]>

export const publicClientConfig = {
  [ChainId.BERACHAIN]: {
    chain: berachain,
    transport: publicTransports[ChainId.BERACHAIN],
  },
  [ChainId.BERACHAIN_BEPOLIA]: {
    chain: berachainBepolia,
    transport: publicTransports[ChainId.BERACHAIN_BEPOLIA],
  },
  [ChainId.HYPER_EVM]: {
    chain: hyperEvm,
    transport: publicTransports[ChainId.HYPER_EVM],
  },
} as const satisfies Record<
  ChainId,
  PublicClientConfig & { chain: (typeof publicChains)[number] }
>
