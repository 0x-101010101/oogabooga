import { PUBLIC_NODES } from '../config/constants'

import {
  http,
  type Address,
  type Chain,
  type PublicClientConfig,
  type Transport,
  createPublicClient,
} from 'viem'
import { berachainTestnet } from 'viem/chains'
import { ChainId } from '../config/constants'

export const berachainBartio = {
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

export const berachainCArtio = {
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

export const berachainMainnet = {
  id: ChainId.BERACHAIN,
  name: 'Berachain Mainnet',
  nativeCurrency: { name: 'BERA', symbol: 'BERA', decimals: 18 },
  rpcUrls: {
    default: {
      http: [
        'https://autumn-dawn-asphalt.furtim-network.quiknode.pro/96f406388726dece280c766ea6dcda3a44348767',
      ],
    },
    public: {
      http: [
        'https://autumn-dawn-asphalt.furtim-network.quiknode.pro/96f406388726dece280c766ea6dcda3a44348767',
      ],
    },
  },
  blockExplorers: {
    default: { name: 'BeraTrail', url: 'https://80094.routescan.io/' },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 0,
    },
  },
} satisfies Chain

const publicTransports = {
  [ChainId.BERACHAIN_ARTIO]: http(berachainTestnet.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_BARTIO]: http(berachainBartio.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_CARTIO]: http(berachainCArtio.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN]: http(berachainCArtio.rpcUrls.default.http[0]),
} as const satisfies Record<ChainId, Transport>

export const publicChains = [
  berachainTestnet,
  berachainBartio,
  berachainCArtio,
  berachainMainnet,
] as const satisfies Readonly<Chain[]>

export const publicClientConfig = {
  [ChainId.BERACHAIN_ARTIO]: {
    chain: {
      ...berachainTestnet,
      contracts: {
        ...berachainTestnet.contracts,
        multicall3: {
          address: '0x9d1dB8253105b007DDDE65Ce262f701814B91125' as Address,
        },
      },
    },
    transport: publicTransports[ChainId.BERACHAIN_ARTIO],
  },
  [ChainId.BERACHAIN_BARTIO]: {
    chain: berachainBartio,
    transport: publicTransports[ChainId.BERACHAIN_BARTIO],
  },
  [ChainId.BERACHAIN_CARTIO]: {
    chain: berachainCArtio,
    transport: publicTransports[ChainId.BERACHAIN_CARTIO],
  },
  [ChainId.BERACHAIN]: {
    chain: berachainMainnet,
    transport: publicTransports[ChainId.BERACHAIN],
  },
} as const satisfies Record<
  ChainId,
  PublicClientConfig & { chain: (typeof publicChains)[number] }
>

export const CLIENT_CONFIG = {
  batch: {
    multicall: {
      batchSize: 1024 * 200,
      wait: 16,
    },
  },
  pollingInterval: 6_000,
}

export const getPublicClient = (chainId: ChainId) => {
  return createPublicClient({
    ...publicClientConfig[chainId as ChainId],
    transport: http(PUBLIC_NODES[chainId]),
    ...CLIENT_CONFIG,
  })
}
