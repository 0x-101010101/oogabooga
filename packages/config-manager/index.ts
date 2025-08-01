import {
  commonConfigs,
  feeRelayerConfigs,
  routerConfig,
  sourceChainConfigs,
} from './config'
import type { NodeEnv } from './env-vars'
import type {
  CommonConfigSupportedChainId,
  FeeRelayerChainId,
  SupportedChainId,
} from './types'

export * from './abi'
export * from './config'
export * from './env-vars'
export * from './types'

export const getSourceChainConfig = (
  chainId: SupportedChainId,
  environment: NodeEnv,
) => sourceChainConfigs[environment][chainId]

export const getCommonConfig = (
  chainId: CommonConfigSupportedChainId,
  environment: NodeEnv,
) => commonConfigs[environment][chainId]

export const getFeeRelayerConfig = (
  chainId: FeeRelayerChainId,
  environment: NodeEnv,
) => feeRelayerConfigs[environment][chainId]

export const getRouterConfig = (
  chainId: SupportedChainId,
  environment: NodeEnv,
) => routerConfig[environment][chainId]
