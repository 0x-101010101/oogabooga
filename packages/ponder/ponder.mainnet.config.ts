import { createConfig } from 'ponder'
import { type HttpTransport, parseAbiItem } from 'viem'
import { AlgebraFactoryAbi } from './abis/AlgebraFactoryAbi'
import { BalancerVaultAbi } from './abis/BalancerVaultAbi'
import { bOOGAAbi } from './abis/bOOGAAbi'
import { ComposableStablePoolFactoryAbi } from './abis/ComposableStablePoolFactory'
import { OBExecutorAbi } from './abis/OBExecutorAbi'
import { OBRouterV1Abi } from './abis/OBRouterV1Abi'
import { OogaRewardsAbi } from './abis/OogaRewardsAbi'
import { UniswapV3FactoryAbi } from './abis/UniswapV3FactoryAbi'
import { WeightedPoolFactoryAbi } from './abis/WeightedPoolFactory'

export const getConfig = (
  berachainRpc: HttpTransport,
  hyperliquidRpc: HttpTransport,
  botanixRpc: HttpTransport,
  monadRpc: HttpTransport,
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
      botanix: {
        id: 3637,
        rpc: botanixRpc,
      },
      monad: {
        id: 143,
        rpc: monadRpc,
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
            address: '0xdA8acE832DF851669851E756Ba9bd996844cF528',
            startBlock: 8665216,
          },
          monad: {
            address: '0x8577D77C67A77E5C55592Ede1fa117306E7C0757',
            startBlock: 36856410,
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
            address: '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411',
            startBlock: 8469317,
          },
          monad: {
            address: '0x5fbD1B5AA82d09359C05428647871fe9aDd3F411',
            startBlock: 36594627,
          },
        },
        abi: OBRouterV1Abi,
      },
      ComposableStablePoolFactory: {
        chain: 'berachain',
        abi: ComposableStablePoolFactoryAbi,
        address: [
          '0xDfA30BDa0375d4763711AB0CC8D91B20bfCC87E1',
          '0x978bacA1a90e6e6a9d61708414b1b2f5bC26d6f7',
        ],
        startBlock: 9464,
      },
      WeightedPoolFactory: {
        chain: 'berachain',
        abi: WeightedPoolFactoryAbi,
        address: [
          '0xa966fA8F2d5B087FFFA499C0C1240589371Af409',
          '0x5A17a84AeD9cC71FaE5359162D55e9Df5467bA5e',
        ],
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
      UniV3Factory: {
        abi: UniswapV3FactoryAbi,
        chain: {
          berachain: {
            address: [
              '0xD84CBf0B02636E7f53dB9E5e45A616E05d710990', // Kodiak
              '0xCaca5910586473646F294d8FA5530cA9E8E3fc38', // HoldStateion
              '0x76fD9D07d5e4D889CAbED96884F15f7ebdcd6B63', // Winnieswap
            ],
            startBlock: 12314,
          },
          hyperliquid: {
            address: [
              '0xB1c0fa0B789320044A6F623cFe5eBda9562602E3', // Hyperswap
              '0x40059a6f242c3de0e639693973004921b04d96ad', // Laminar
              '0xFf7B3e8C00e57ea31477c32A5B52a58Eea47b072', // Hybra
              '0x2dC0Ec0F0db8bAF250eCccF268D7dFbF59346E5E', // ProjectX
              '0xA87c8308722237F6442Ef4762B7287afB84fB191', // Ramses
              '0x2566163ea012C9E67c1C7080e0a073f20B548030', // UpHeaval
              '0xD883a0B7889475d362CEA8fDf588266a3da554A1', // UltraSolidV3
            ],
            startBlock: 11648,
          },
          botanix: {
            // bitzy
            address: ['0xa8C00286d8d37131c1d033dEeE2F754148932800'],
            startBlock: 186643,
          },
          monad: {
            address: [
              // PancakeV3
              '0x0BFbCF9fa4f9C56B0F40a671Ad40E0805A091865',
              // UniswapV3
              '0x204faca1764b154221e35c0d20abb3c525710498',
              // OctoSwapV3
              '0x30Db57A29ACf3641dfc3885AF2e5f1F5A408D9CB',
              // MoneySwapV3
              '0xC1e98D0A2a58fB8aBd10ccc30a58efff4080Aa21',
              // PinotFinanceV3
              '0xfd9c7369347E3b0a80e65223384831B2926ff4D0',
              //  swyrlv3
              '0x02a898F85a6984213Ac6d2577ff3406394172abf',
              // dyorswapv3
              '0xc474aecca08e858313aaecb23f384ad0f5e553fa',
            ],
            startBlock: 23058782,
          },
        },
      },
      KittenSwapV3Factory: {
        abi: [
          parseAbiItem(
            'event PoolCreated(address indexed token0, address indexed token1, int24 indexed tickSpacing, address pool)',
          ),
        ],
        chain: {
          hyperliquid: {
            address: [
              '0x2E08F5Ff603E4343864B14599CAeDb19918BDCaF', // KittenswapV3
              '0x32b9dA73215255d50D84FeB51540B75acC1324c2', // HybraV4
            ],
            startBlock: 12314,
          },
        },
      },
      AlgebraFactory: {
        abi: AlgebraFactoryAbi,
        chain: {
          berachain: {
            address: [
              '0x79164EA9C1AA75d19DDFc71eBEAEA8092D1e71CE', // Bulla
              '0x7d53327D78EFD0b463bd8d7dc938C52402323b95', // Wasabee
            ],
            startBlock: 12314,
          },
          hyperliquid: {
            address: [
              '0x1d9DcF8238daf2E078FF639a5Ded6b518BF3E585', // Hypercat
              '0x10253594A832f967994b44f33411940533302ACb', // GLiquid
              '0x5f95E92c338e6453111Fc55ee66D4AafccE661A7', // KittenSwapAlg
              '0x41ba59415eC75AC4242dd157F2a7A282F1e75652', // HxFinance
              '0xF77Bd082c627aA54591cF2f2EaA811fd1AB3b1F3', // NestV3
            ],
            startBlock: 11648,
          },
          botanix: {
            // arch
            address: ['0x57Fd247Ce7922067710452923806F52F4b1c2D34'],
            startBlock: 674333,
          },
        },
      },
    },
  })
}
