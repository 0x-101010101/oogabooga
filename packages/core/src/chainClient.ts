import {
  http,
  type Chain,
  type Hex,
  createPublicClient,
  createWalletClient,
  defineChain,
  publicActions,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import * as chains from 'viem/chains'

export const berachainTestnetcArtio = defineChain({
  id: 80000,
  name: 'Berachain cArtio',
  nativeCurrency: {
    decimals: 18,
    name: 'BERA Token',
    symbol: 'BERA',
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 121028,
    },
  },
  rpcUrls: {
    default: {
      http: ['https://woodbeard-eth-cartio.berachain.com/'],
    },
    public: {
      http: ['https://woodbeard-eth-cartio.berachain.com/'],
    },
  },
  blockExplorers: {
    default: { name: 'BeraTrail', url: 'https://80000.testnet.routescan.io/' },
  },
  testnet: true,
})

const berachainMainnet = {
  id: 80094,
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

export const getAccount = (privateKey: Hex) => privateKeyToAccount(privateKey)

export const getChain = (chainId: number) => {
  for (const chain of Object.values(chains)) {
    if ('id' in chain) {
      if (chain.id === chainId) {
        return chain
      } else if (chainId === berachainTestnetcArtio.id) {
        return berachainTestnetcArtio
      } else if (chainId === berachainMainnet.id) {
        return berachainMainnet
      }
    }
  }

  throw new Error(`Chain with id ${chainId} not found`)
}

export const getPublicClient = (chainId: number, rpcUrl: string) =>
  createPublicClient({
    batch: {
      multicall: true,
    },
    transport: http(rpcUrl),
    chain: getChain(chainId),
  })

export const getWalletClient = (
  chainId: number,
  rpcUrl: string,
  privateKey: Hex,
) => {
  const account = getAccount(privateKey)

  return createWalletClient({
    account,
    transport: http(rpcUrl),
    chain: getChain(chainId),
  }).extend(publicActions)
}
