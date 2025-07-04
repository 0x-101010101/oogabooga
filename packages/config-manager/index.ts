import { commonConfigs, feeRelayerConfigs, sourceChainConfigs } from './config'
import type { NodeEnv } from './env-vars'
import type {
  CommonConfigSupportedChainId,
  FeeRelayerChainId,
  SupportedChainId,
} from './types'

export * from './env-vars'
export * from './types'
export * from './config'
export * from './abi'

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
