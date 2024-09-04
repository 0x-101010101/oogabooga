import { baseConfigs } from './config'
import type { NodeEnv, SupportedChainId } from './types'

export const getBaseConfig = (
  chainId: SupportedChainId,
  environment: NodeEnv,
) => baseConfigs[environment][chainId]
