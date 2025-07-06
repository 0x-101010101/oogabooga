import { createPublicClient, http } from 'viem'
import { berachainTestnetbArtio } from 'viem/chains'
import { RPC_URL } from './config'

export const chainClient = createPublicClient({
  transport: http(RPC_URL),
  chain: berachainTestnetbArtio,
})
