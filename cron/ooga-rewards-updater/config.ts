import type { NodeEnv, SupportedChainId } from '@oogabooga/config-manager/types'
import { getEnvOrThrow } from '@oogabooga/core'
import type { Hex } from 'viem'

export const PRIVATE_KEY = getEnvOrThrow<Hex>('PRIVATE_KEY')
export const RPC_URL = getEnvOrThrow('RPC_URL')
export const NODE_ENV = getEnvOrThrow<NodeEnv>('NODE_ENV')
export const SENTRY_DSN = getEnvOrThrow('SENTRY_DSN')
export const SENTRY_ENVIRONMENT = getEnvOrThrow('SENTRY_ENVIRONMENT')
export const CHAIN_ID = Number(
  getEnvOrThrow<string>('CHAIN_ID'),
) as SupportedChainId
