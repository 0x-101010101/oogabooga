import { createConfig } from 'ponder'
import type { HttpTransport } from 'viem'
import { OBExecutorAbi } from './abis/OBExecutorAbi'
import { OBRouterV1Abi } from './abis/OBRouterV1Abi'

export const getConfig = ({
  beraRPC,
}: {
  beraRPC: HttpTransport
}) =>
  createConfig({
    networks: {
      berachain: {
        chainId: 80094,
        transport: beraRPC,
      },
    },
    contracts: {
      OBExecutor: {
        network: 'berachain',
        abi: OBExecutorAbi,
        address: '0xE06D3D174474C2C8dCcb973296Ebed49e6f6Cb5b',
        startBlock: 324512,
      },
      OBRouterV1: {
        network: 'berachain',
        abi: OBRouterV1Abi,
        address: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
        startBlock: 324008,
      },
    },
  })
