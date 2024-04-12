import { publicClientConfig } from 'sushi/config'
import { http, createPublicClient } from 'viem'
import { RPC_URL } from './config'

// TODO: separate testnet and mainnet
export const client = createPublicClient({
  chain: publicClientConfig[80085].chain,
  transport: http(RPC_URL),
})
