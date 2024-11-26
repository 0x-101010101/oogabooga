import { createConfig } from '@ponder/core'
import { http } from 'viem'

import { OogaBucks } from './abis/OogaBucksAbi'

export default createConfig({
  networks: {
    arbitrumOne: {
      chainId: 42161,
      transport: http(process.env['PONDER_RPC_URL_42161']),
    },
  },
  contracts: {
    OogaBucks: {
      network: 'arbitrumOne',
      abi: OogaBucks,
      address: '0xbBE52eb5e079cd2E9B31FFd21d677Cf24F7cB925',
      startBlock: 268874004,
    },
  },
})
