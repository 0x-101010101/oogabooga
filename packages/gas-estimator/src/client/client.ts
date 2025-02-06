import { PUBLIC_NODES } from '../config/constants'

import { berachainMainnet, berachainTestnetcArtio } from '@oogabooga/core'
import {
  http,
  type Address,
  type Chain,
  type PublicClientConfig,
  type Transport,
  createPublicClient,
} from 'viem'
import { berachainTestnet, berachainTestnetbArtio } from 'viem/chains'
import { ChainId } from '../config/constants'

const publicTransports = {
  [ChainId.BERACHAIN_ARTIO]: http(berachainTestnet.rpcUrls.default.http[0]),
  [ChainId.BERACHAIN_BARTIO]: http(
    berachainTestnetbArtio.rpcUrls.default.http[0],
  ),
  [ChainId.BERACHAIN_CARTIO]: http(
    berachainTestnetcArtio.rpcUrls.default.http[0],
  ),
  [ChainId.BERACHAIN]: http(berachainMainnet.rpcUrls.default.http[0]),
} as const satisfies Record<ChainId, Transport>

export const publicChains = [
  berachainTestnet,
  berachainTestnetbArtio,
  berachainTestnetcArtio,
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
    chain: berachainTestnetbArtio,
    transport: publicTransports[ChainId.BERACHAIN_BARTIO],
  },
  [ChainId.BERACHAIN_CARTIO]: {
    chain: berachainTestnetcArtio,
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
