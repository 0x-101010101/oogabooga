import { createConfig } from 'ponder'
import type { HttpTransport } from 'viem'
import { BalancerVaultAbi } from './abis/BalancerVaultAbi'
import { bOOGAAbi } from './abis/bOOGAAbi'
import { ComposableStablePoolFactoryAbi } from './abis/ComposableStablePoolFactory'
import { OBExecutorAbi } from './abis/OBExecutorAbi'
import { OBRouterV1Abi } from './abis/OBRouterV1Abi'
import { OogaRewardsAbi } from './abis/OogaRewardsAbi'
import { WeightedPoolFactoryAbi } from './abis/WeightedPoolFactory'

export const getConfig = (
  berachainRpc: HttpTransport,
  hyperliquidRpc: HttpTransport,
) => {
  return createConfig({
    ordering: 'multichain',
    chains: {
      berachain: {
        id: 80094,
        rpc: berachainRpc,
      },
      hyperliquid: {
        id: 999,
        rpc: hyperliquidRpc,
      },
    },
    contracts: {
      OBExecutor: {
        chain: {
          berachain: {
            address: [
              '0xE06D3D174474C2C8dCcb973296Ebed49e6f6Cb5b',
              '0xa154CCD02848068ceC1c16B3126EBb2BE73553Ed',
              '0xfAF1Cb8F11373E37931892DC23e0c634b612b177',
              '0xa700f8e594098a3607fFb603c91e9DFd37017Cf7',
            ],
            startBlock: 324512,
          },
          hyperliquid: {
            address: '0x0fa8Abbc9373e9C49B21E15B6101eD3D19B6CA33',
            startBlock: 6654061,
          },
        },
        abi: OBExecutorAbi,
      },
      OBRouterV1: {
        chain: {
          berachain: {
            address: '0xFd88aD4849BA0F729D6fF4bC27Ff948Ab1Ac3dE7',
            startBlock: 324008,
          },
          hyperliquid: {
            address: '0xCDF52a14ec73C1C0358d43513Fa39c5cF4E1Ae1C',
            startBlock: 6282017,
          },
        },
        abi: OBRouterV1Abi,
      },
      ComposableStablePoolFactory: {
        chain: 'berachain',
        abi: ComposableStablePoolFactoryAbi,
        address: '0xDfA30BDa0375d4763711AB0CC8D91B20bfCC87E1',
        startBlock: 9464,
      },
      WeightedPoolFactory: {
        chain: 'berachain',
        abi: WeightedPoolFactoryAbi,
        address: '0xa966fA8F2d5B087FFFA499C0C1240589371Af409',
        startBlock: 9449,
      },
      Vault: {
        chain: 'berachain',
        abi: BalancerVaultAbi,
        address: '0x4Be03f781C497A489E3cB0287833452cA9B9E80B',
        startBlock: 9384,
      },
      bOOGA: {
        chain: 'berachain',
        abi: bOOGAAbi,
        address: '0xFa663E26B34EC3A45f5e1d3484CFBF3cF10f42af',
        startBlock: 3649204,
      },
      OogaRewards: {
        chain: 'berachain',
        abi: OogaRewardsAbi,
        address: '0x74289002d52e767b7528b82450ba56dc6aa37fcd',
        startBlock: 3650489,
      },
    },
  })
}
