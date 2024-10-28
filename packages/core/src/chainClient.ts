import {
  http,
  type Hex,
  createPublicClient,
  createWalletClient,
  publicActions,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import * as chains from 'viem/chains'

export const getAccount = (privateKey: Hex) => privateKeyToAccount(privateKey)

export const getChain = (chainId: number) => {
  for (const chain of Object.values(chains)) {
    if ('id' in chain) {
      if (chain.id === chainId) {
        return chain
      }
    }
  }

  throw new Error(`Chain with id ${chainId} not found`)
}

export const getPublicClient = (chainId: number, rpcUrl: string) =>
  createPublicClient({
    batch: {
      multicall: true,
    },
    transport: http(rpcUrl),
    chain: getChain(chainId),
  })

export const getWalletClient = (
  chainId: number,
  rpcUrl: string,
  privateKey: Hex,
) => {
  const account = getAccount(privateKey)

  return createWalletClient({
    account,
    transport: http(rpcUrl),
    chain: getChain(chainId),
  }).extend(publicActions)
}
