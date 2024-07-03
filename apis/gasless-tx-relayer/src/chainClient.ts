import { logger } from '@oogabooga/utils'
import {
  http,
  createPublicClient,
  createWalletClient,
  publicActions,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { berachainTestnet } from 'viem/chains'
import { PRIVATE_KEY, RPC_URL } from './config'

export const account = privateKeyToAccount(PRIVATE_KEY)

export const publicClient = createPublicClient({
  batch: {
    multicall: true,
  },
  transport: http(RPC_URL),
  chain: berachainTestnet,
})

export const walletClient = createWalletClient({
  account,
  transport: http(RPC_URL),
  chain: berachainTestnet,
}).extend(publicActions)

logger.noInitLog(
  `Wallet Client connected to account ${walletClient.account.address} on chain ${walletClient.chain.name}`,
)

export type WalletClient = typeof walletClient
