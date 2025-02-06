import type { ChainId } from 'sushi'
import { publicClientConfig } from 'sushi/config'
import { http, createPublicClient } from 'viem'
import { PUBLIC_NODES } from '../config/constants'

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
