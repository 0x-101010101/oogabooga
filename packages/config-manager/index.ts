import { baseConfigs } from './config'
import type { NodeEnv } from './env-vars'
import type { SupportedChainId } from './types'

export * from './env-vars'
export * from './types'
export * from './config'
export * from './abi'

export const getBaseConfig = (
  chainId: SupportedChainId,
  environment: NodeEnv,
) => baseConfigs[environment][chainId]
