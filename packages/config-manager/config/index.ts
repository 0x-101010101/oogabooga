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
      routerGraphUrl:
        'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/router-berachain-bartio/1.1/gn',
      obRouterGraphUrl:
        'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/ob-router-stats-v4-berachain-bartio/1.4/gn',
    },
  },
  production: {
    [ChainId.BERACHAIN_BARTIO]: {
      oogaRewardsAddress: '0x1F58d9B7abe665488191A0b4fe963d34A8d76956',
      oogaStakedTokenAddress: '0xf1614E3DFf809CAA5360a1B0609A7BAf39943445',
      oogaTokenAddress: OOGA_ADDRESS[ChainId.BERACHAIN_BARTIO] as Address,
      obFeeVaultAddress: '0x9cbcf539445E1A7F2a34824E27185fF9FD52c4a0',
      routerGraphUrl:
        'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/router-berachain-bartio/1.1/gn',
      obRouterGraphUrl:
        'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/ob-router-stats-v4-berachain-bartio/1.4/gn',
    },
  },
}
