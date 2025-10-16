import { hyperEvm } from '@oogabooga/core'
import { type Chain, http, type PublicClientConfig, type Transport } from 'viem'
import { botanix as _botanix, berachain, berachainBepolia } from 'viem/chains'
import { ChainId, type TestnetChainId } from '../chain/index.js'

export type PublicClientConfigChainIds = Exclude<ChainId, TestnetChainId>

const botanix = {
  ..._botanix,
  contracts: {
    ..._botanix.contracts,
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 516999,
    },
  },
} satisfies Chain

const publicTransports = {
  [ChainId.BERACHAIN]: http(berachain.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_BEPOLIA]: http(berachainBepolia.rpcUrls.default.http[0]),
  [ChainId.HYPER_EVM]: http(hyperEvm.rpcUrls.default.http[0]),
  [ChainId.BOTANIX]: http(botanix.rpcUrls.default.http[0]),
} as const satisfies Record<ChainId, Transport>

export const publicChains = [
  berachain,
  berachainBepolia,
  hyperEvm,
  botanix,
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
  [ChainId.BOTANIX]: {
    chain: botanix,
    transport: publicTransports[ChainId.BOTANIX],
  },
} as const satisfies Record<
  ChainId,
  PublicClientConfig & { chain: (typeof publicChains)[number] }
>
