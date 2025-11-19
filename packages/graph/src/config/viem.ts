import { hyperEvm } from '@oogabooga/core'
import { _ } from '@oogabooga/core/radash'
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
} as const satisfies Chain

export const monad = {
  id: 143,
  name: 'Monad Mainnet',
  nativeCurrency: {
    decimals: 18,
    name: 'MON',
    symbol: 'MON',
  },
  rpcUrls: {
    default: {
      http: [],
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 9248132,
    },
  },
} as const satisfies Chain

export const chainNativeTokenURIs = {
  [ChainId.BERACHAIN]: 'https://images.oogabooga.io/bera.png',
  [ChainId.BERACHAIN_BEPOLIA]: 'https://images.oogabooga.io/bera.png',
  [ChainId.HYPER_EVM]: 'https://images.oogabooga.io/hype-real.png',
  [ChainId.BOTANIX]: '', // Left empty on purpose, no images required
  [ChainId.MONAD]: '', // Left empty for now
} as const satisfies Record<ChainId, string>

const publicTransports = {
  [ChainId.BERACHAIN]: http(berachain.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_BEPOLIA]: http(berachainBepolia.rpcUrls.default.http[0]),
  [ChainId.HYPER_EVM]: http(hyperEvm.rpcUrls.default.http[0]),
  [ChainId.BOTANIX]: http(botanix.rpcUrls.default.http[0]),
  [ChainId.MONAD]: http(),
} as const satisfies Record<ChainId, Transport>

export const publicChains = [
  berachain,
  berachainBepolia,
  hyperEvm,
  botanix,
  monad,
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
  [ChainId.MONAD]: {
    chain: monad,
    transport: publicTransports[ChainId.MONAD],
  },
} as const satisfies Record<
  ChainId,
  PublicClientConfig & { chain: (typeof publicChains)[number] }
>

export const natives = _.objectify(
  publicChains,
  (chain) => chain.id,
  (chain) => [chain.nativeCurrency, chainNativeTokenURIs[chain.id]] as const,
)
