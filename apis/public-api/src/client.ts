import { http, createPublicClient } from 'viem'
import { berachainTestnet } from 'viem/chains'
import { RPC_URL } from './config'

// TODO: separate testnet and mainnet
export const client = createPublicClient({
  chain: berachainTestnet,
  transport: http(RPC_URL),
})
