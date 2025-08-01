import { getPublicClient } from '@oogabooga/core'
import { CHAIN_ID, RPC_URL } from './config'

export const publicClient = getPublicClient(CHAIN_ID, RPC_URL)
