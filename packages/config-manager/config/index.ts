import { ChainId, OOGA_ADDRESS, TOOGA_ADDRESS } from '@oogabooga/graph'
import { type Address, parseEther } from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'
import type { NodeEnv } from '../env-vars'
import type { BaseConfig, GlobalConfig, SupportedChainId } from '../types'

export const globalConfigs: Record<NodeEnv, GlobalConfig> = {
  local: {
    tradingCompetitionContractDomain: {
      chain: berachainTestnetbArtio,
      contract: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
    },
    tradingCompetitionStartingBalance: {
      Default: parseEther('1'),
      GudBera: parseEther('2'),
      SuperBera: parseEther('5'),
    },
  },
  development: {
    tradingCompetitionContractDomain: {
      chain: berachainTestnetbArtio,
      contract: '0xe7aBe081Ed729746309810c8E8FB568Ce80bD675',
    },
    tradingCompetitionStartingBalance: {
      Default: parseEther('1'),
      GudBera: parseEther('2'),
      SuperBera: parseEther('5'),
    },
  },
  production: {
    tradingCompetitionContractDomain: {
      chain: berachainTestnetbArtio,
      contract: '0xB2C89ea4020c239CbF0A4fFe39b900d36910E481',
    },
    tradingCompetitionStartingBalance: {
      Default: parseEther('1'),
      GudBera: parseEther('2'),
      SuperBera: parseEther('5'),
    },
  },
}

export const baseConfigs: Record<
  NodeEnv,
  Record<SupportedChainId, BaseConfig>
> = {
  local: {
    [ChainId.BERACHAIN_BARTIO]: {
      oogaRewardsAddress: '0x16ED430Bc7a93dF31131d9854CA3A67AEAAE9fD4',
      oogaStakedTokenAddress: '0x9D80709C9BE9E003Dc082F81A2542Ca7f619CA7B',
      oogaTokenAddress: TOOGA_ADDRESS[ChainId.BERACHAIN_BARTIO] as Address,
      obFeeVaultAddress: '0x9cbcf539445E1A7F2a34824E27185fF9FD52c4a0',
      obFeeManager: '0x03F22386Fd072C5020424812A277593F28B706Ab',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN_CARTIO]: {
      oogaRewardsAddress: '0x501aE839eA58D3B58761E017f87358117b7894D9',
      oogaStakedTokenAddress: '0x5f1A9bfC9D249e60F244cDDde0B3FDd2d1575990',
      oogaTokenAddress: TOOGA_ADDRESS[ChainId.BERACHAIN_CARTIO] as Address,
      obFeeVaultAddress: '0x2284a905f4b022304f3f15da2a1360867bdc4f18',
      obFeeManager: '0xd9Ab9feA3CCb79CbbFb876711D3EE99C8ce270E6',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x0', // todo replace once available
      oogaStakedTokenAddress: '0x0', // todo replace once available
      oogaTokenAddress: '0x0', // todo replace once available
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0x0', // todo replace once available
      feeCollector: '0x0', // todo replace once available,
    },
  },
  development: {
    [ChainId.BERACHAIN_BARTIO]: {
      oogaRewardsAddress: '0x16ED430Bc7a93dF31131d9854CA3A67AEAAE9fD4',
      oogaStakedTokenAddress: '0x9D80709C9BE9E003Dc082F81A2542Ca7f619CA7B',
      oogaTokenAddress: TOOGA_ADDRESS[ChainId.BERACHAIN_BARTIO] as Address,
      obFeeVaultAddress: '0x9cbcf539445E1A7F2a34824E27185fF9FD52c4a0',
      obFeeManager: '0x03F22386Fd072C5020424812A277593F28B706Ab',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN_CARTIO]: {
      oogaRewardsAddress: '0x501aE839eA58D3B58761E017f87358117b7894D9',
      oogaStakedTokenAddress: '0x5f1A9bfC9D249e60F244cDDde0B3FDd2d1575990',
      oogaTokenAddress: TOOGA_ADDRESS[ChainId.BERACHAIN_CARTIO] as Address,
      obFeeVaultAddress: '0x2284a905f4b022304f3f15da2a1360867bdc4f18',
      obFeeManager: '0xd9Ab9feA3CCb79CbbFb876711D3EE99C8ce270E6',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x0', // todo replace once available
      oogaStakedTokenAddress: '0x0', // todo replace once available
      oogaTokenAddress: '0x0', // todo replace once available
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0x0', // todo replace once available
      feeCollector: '0x0', // todo replace once available,
    },
  },
  production: {
    [ChainId.BERACHAIN_BARTIO]: {
      oogaRewardsAddress: '0x1F58d9B7abe665488191A0b4fe963d34A8d76956',
      oogaStakedTokenAddress: '0xf1614E3DFf809CAA5360a1B0609A7BAf39943445',
      oogaTokenAddress: OOGA_ADDRESS[ChainId.BERACHAIN_BARTIO] as Address,
      obFeeVaultAddress: '0x9cbcf539445E1A7F2a34824E27185fF9FD52c4a0',
      obFeeManager: '0xd5FE24b70d2651F10e3381BaC4b89B2766042908',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN_CARTIO]: {
      oogaRewardsAddress: '0x63DbDE9cc34D042259fBF47A85cf22dec1C2cfB1',
      oogaStakedTokenAddress: '0x142aA49A22043960326b3422103C6a83812374F3',
      oogaTokenAddress: OOGA_ADDRESS[ChainId.BERACHAIN_CARTIO] as Address,
      obFeeVaultAddress: '0x2284a905f4b022304f3f15da2a1360867bdc4f18',
      obFeeManager: '0xd9Ab9feA3CCb79CbbFb876711D3EE99C8ce270E6',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN]: {
      oogaRewardsAddress: '0x0', // todo replace once available
      oogaStakedTokenAddress: '0x0', // todo replace once available
      oogaTokenAddress: '0x0', // todo replace once available
      obFeeVaultAddress: '0x37b987E10215E55fcdf2Bc78f50F98AB2166C642',
      obFeeManager: '0x55CF74c79A45F0Aa8Cd802d5F9f5D23c001d1EAc',
      feeCollector: '0x9f396B66957363C4Aa3BC1d530585A956086254e', // todo replace once available,
    },
  },
}
