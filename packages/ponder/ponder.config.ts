import { createConfig } from '@ponder/core'
import { http } from 'viem'

import { OBExecutorAbi } from './abis/OBExecutorAbi'
import { OogaBucksAbi } from './abis/OogaBucksAbi'

export const getConfig = (arbRPC?: string, bArtioRPC?: string) =>
  createConfig({
    networks: {
      arbitrumOne: {
        chainId: 42161,
        transport: http(arbRPC),
      },
      bArtioBerachain: {
        chainId: 80084,
        transport: http(bArtioRPC),
      },
    },
    contracts: {
      OogaBucks: {
        network: 'arbitrumOne',
        abi: OogaBucksAbi,
        address: '0xbBE52eb5e079cd2E9B31FFd21d677Cf24F7cB925',
        startBlock: 268874004,
      },
      OBExecutor: {
        network: 'bArtioBerachain',
        abi: OBExecutorAbi,
        address: '0x16AF8dFE7584C94e04c764CA004B5D5feB72fA9f',
        startBlock: 7651849,
      },
    },
  })
