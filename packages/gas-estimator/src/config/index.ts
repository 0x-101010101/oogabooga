import { ChainId } from 'sushi'
import type { NetworksConfig } from '../types/provider'

export const NETWORKS: Record<number, Omit<NetworksConfig, 'rpcUrl'>> = {
  [ChainId.BERACHAIN_ARTIO]: {
    defaultGasPrice: 22,
    maxGasPrice: 200,
    blocksCount: 10,
    percentile: 5,
  },
  [ChainId.BERACHAIN_BARTIO]: {
    defaultGasPrice: 5,
    maxGasPrice: 200,
    blocksCount: 10,
    percentile: 5,
  },
  [ChainId.BERACHAIN_CARTIO]: {
    defaultGasPrice: 5,
    maxGasPrice: 200,
    blocksCount: 200,
    percentile: 5,
  },
  [ChainId.BERACHAIN]: {
    defaultGasPrice: 75,
    maxGasPrice: 1000,
    blocksCount: 10,
    percentile: 5,
  },
}

export const getNetworkConfig = (
  rpcUrl: string,
  chainId: ChainId,
): NetworksConfig => {
  const network = NETWORKS[chainId]
  return { ...network, rpcUrl }
}
