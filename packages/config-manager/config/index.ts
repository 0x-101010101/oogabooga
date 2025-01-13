import { ChainId, OOGA_ADDRESS, TOOGA_ADDRESS } from 'sushi'
import type { Address } from 'viem'
import type { BaseConfig, NodeEnv, SupportedChainId } from '../types'

export const baseConfigs: Record<
  NodeEnv,
  Record<SupportedChainId, BaseConfig>
> = {
  development: {
    [ChainId.BERACHAIN_BARTIO]: {
      oogaRewardsAddress: '0x16ED430Bc7a93dF31131d9854CA3A67AEAAE9fD4',
      oogaStakedTokenAddress: '0x9D80709C9BE9E003Dc082F81A2542Ca7f619CA7B',
      oogaTokenAddress: TOOGA_ADDRESS[ChainId.BERACHAIN_BARTIO] as Address,
      obFeeVaultAddress: '0x9cbcf539445E1A7F2a34824E27185fF9FD52c4a0',
      obFeeManager: '0x252e6bcB0A5bCAeB71b563EEa0c023E909Cd888a',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN_CARTIO]: {
      oogaRewardsAddress: '0x501aE839eA58D3B58761E017f87358117b7894D9',
      oogaStakedTokenAddress: '0x5f1A9bfC9D249e60F244cDDde0B3FDd2d1575990',
      oogaTokenAddress: TOOGA_ADDRESS[ChainId.BERACHAIN_CARTIO] as Address,
      obFeeVaultAddress: '0x2284a905f4b022304f3f15da2a1360867bdc4f18',
      obFeeManager: '0x236B8568487db11f52c3FB12A402711B2E2e0657',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
  },
  production: {
    [ChainId.BERACHAIN_BARTIO]: {
      oogaRewardsAddress: '0x1F58d9B7abe665488191A0b4fe963d34A8d76956',
      oogaStakedTokenAddress: '0xf1614E3DFf809CAA5360a1B0609A7BAf39943445',
      oogaTokenAddress: OOGA_ADDRESS[ChainId.BERACHAIN_BARTIO] as Address,
      obFeeVaultAddress: '0x9cbcf539445E1A7F2a34824E27185fF9FD52c4a0',
      obFeeManager: '0x252e6bcB0A5bCAeB71b563EEa0c023E909Cd888a',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
    [ChainId.BERACHAIN_CARTIO]: {
      oogaRewardsAddress: '0x63DbDE9cc34D042259fBF47A85cf22dec1C2cfB1',
      oogaStakedTokenAddress: '0x142aA49A22043960326b3422103C6a83812374F3',
      oogaTokenAddress: OOGA_ADDRESS[ChainId.BERACHAIN_CARTIO] as Address,
      obFeeVaultAddress: '0x2284a905f4b022304f3f15da2a1360867bdc4f18',
      obFeeManager: '0x236B8568487db11f52c3FB12A402711B2E2e0657',
      feeCollector: '0x6C95A0EE4Cb66B36a27D08d3Ba18C133D821D816',
    },
  },
}
