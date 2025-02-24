import { createConfig } from 'ponder'
import { http } from 'viem'
import { OBExecutorAbi } from './abis/OBExecutorAbi'
import { OBRouterV0Abi } from './abis/OBRouterV0Abi'
import { OBRouterV1Abi } from './abis/OBRouterV1Abi'
import { OBTradingLedgerAbi } from './abis/OBTradingLedgerAbi'
import { OogaBucksAbi } from './abis/OogaBucksAbi'
import { RouterAbi } from './abis/RouterAbi'

export const getConfig = ({
  arbRPC,
  bArtioRPC,
}: {
  arbRPC?: string
  bArtioRPC?: string
  cArtioRPC?: string
}) =>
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
      // cArtioBerachain: {
      //   chainId: 80000,
      //   transport: http(cArtioRPC),
      // },
    },
    contracts: {
      OBTradingLedger: {
        network: 'bArtioBerachain',
        abi: OBTradingLedgerAbi,
        address: [
          '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
          '0xB2C89ea4020c239CbF0A4fFe39b900d36910E481',
        ],
        startBlock: 9345080,
      },
      OogaBucks: {
        network: 'arbitrumOne',
        abi: OogaBucksAbi,
        address: '0xbBE52eb5e079cd2E9B31FFd21d677Cf24F7cB925',
        startBlock: 268874004,
      },
      OBExecutor: {
        network: 'bArtioBerachain',
        abi: OBExecutorAbi,
        address: [
          '0x16AF8dFE7584C94e04c764CA004B5D5feB72fA9f',
          '0x92bfc41b2980131386629e67253387cdc5754c04',
        ],
        startBlock: 7651849,
      },
      Router: {
        network: 'bArtioBerachain',
        abi: RouterAbi,
        address: [
          '0x3d58436B0341c8af14592A9fb86940a13EE2CE09',
          '0x20e7a6ad9c2a63b00efad0afb9251477b8f95db6',
        ],
        startBlock: 622030,
      },
      OBRouterV0: {
        network: 'bArtioBerachain',
        abi: OBRouterV0Abi,
        address: [
          '0x014e37443C5112E4312F04Ce9eC60f600c46e71b',
          '0x7bC98B68bCBb16cEC81EdDcEa1A3746Fdc5025A4',
        ],
        startBlock: 2437990,
      },
      OBRouterV1: {
        network: {
          bArtioBerachain: {
            address: [
              '0xFCc7bc3327250ca7e27a3b51ff1c38e2C2470AC7',
              '0xA954f73434D48df52040eC85b30209C53b560B6B',
              '0xF6eDCa3C79b4A3DFA82418e278a81604083b999D',
            ],
            startBlock: 3665189,
          },
          // cArtioBerachain: {
          //   address: '0xA2045789769A8fb42Fb0DCD81e6e0a3fE316143A',
          //   startBlock: 1661467,
          // },
        },
        abi: OBRouterV1Abi,
      },
    },
  })
