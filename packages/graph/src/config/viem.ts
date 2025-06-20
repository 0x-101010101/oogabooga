import { hyperEvm } from '@oogabooga/core'
import { http, type Chain, type PublicClientConfig, type Transport } from 'viem'
import { berachain, berachainBepolia } from 'viem/chains'
import { ChainId, type TestnetChainId } from '../chain/index.js'

const berachainBartio = {
  id: ChainId.BERACHAIN_BARTIO,
  name: 'Berachain Bartio',
  testnet: true,
  nativeCurrency: { name: 'BERA', symbol: 'BERA', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.bartio.berachain.org'],
    },
    public: {
      http: ['https://rpc.bartio.berachain.org'],
    },
  },
  blockExplorers: {
    default: { name: 'BeraTrail', url: 'https://bartio.beratrail.io/' },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 109269,
    },
  },
} satisfies Chain

const berachainCArtio = {
  id: ChainId.BERACHAIN_CARTIO,
  name: 'Berachain cArtio',
  testnet: true,
  nativeCurrency: { name: 'BERA', symbol: 'BERA', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rockbeard-eth-cartio.berachain.com'],
    },
    public: {
      http: ['https://rockbeard-eth-cartio.berachain.com'],
    },
  },
  blockExplorers: {
    default: { name: 'BeraTrail', url: 'https://80000.testnet.routescan.io/' },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 121028,
    },
  },
} satisfies Chain

export type PublicClientConfigChainIds = Exclude<ChainId, TestnetChainId>

const publicTransports = {
  [ChainId.BERACHAIN_BARTIO]: http(berachainBartio.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_CARTIO]: http(berachainCArtio.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN]: http(berachain.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_BEPOLIA]: http(berachainBepolia.rpcUrls.default.http[0]),
  [ChainId.HYPER_EVM]: http(hyperEvm.rpcUrls.default.http[0]),
} as const satisfies Record<ChainId, Transport>

export const publicChains = [
  berachainBartio,
  berachainCArtio,
  berachain,
  berachainBepolia,
  hyperEvm,
] as const satisfies Readonly<Chain[]>

export const publicClientConfig = {
  [ChainId.BERACHAIN_BARTIO]: {
    chain: berachainBartio,
    transport: publicTransports[ChainId.BERACHAIN_BARTIO],
  },
  [ChainId.BERACHAIN_CARTIO]: {
    chain: berachainCArtio,
    transport: publicTransports[ChainId.BERACHAIN_CARTIO],
  },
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
