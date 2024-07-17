import { getEnv, getEnvOrThrow } from '@oogabooga/utils'
import type { GaslessTxForwarderChainId } from 'sushi/config'
import type { Address } from 'viem'

/// What port to listen
export const PORT = getEnv<number>('PORT', 89)

export const RPC_URL = getEnvOrThrow('RPC_URL')

export const SENTRY_DSN = getEnv('SENTRY_DSN') as string
export const SENTRY_ENVIRONMENT = getEnv('SENTRY_ENVIRONMENT') as string

export const PRIVATE_KEY = getEnvOrThrow<`0x${string}`>('PRIVATE_KEY')

export const CHAIN_ID = Number.parseInt(
  getEnvOrThrow('CHAIN_ID', '80084'),
) as GaslessTxForwarderChainId

export const NATIVE_ADDRESS: Address =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

export const ROUTER_SERVER = getEnvOrThrow('ROUTER_SERVER')
