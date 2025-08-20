import {
  type Address,
  createClient,
  createPublicClient,
  createWalletClient,
  defineChain,
  type Hex,
  http,
  type MulticallParameters,
  type MulticallReturnType,
  type PublicClient,
  publicActions,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import * as chains from 'viem/chains'
import { traceCall } from './traceCall'
import type {
  TraceCallParameters,
  TraceTransactionParameters,
} from './tracer-schema'
import {
  traceTransaction,
  traceTransaction4Byte,
  traceTransactionCalls,
  traceTransactionPrestate,
} from './traceTransaction'

const multicall3BlockNumberAbi = [
  {
    inputs: [],
    name: 'getBlockNumber',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const

function getMulticall3Address(client: PublicClient): Address {
  if (!client.chain?.contracts?.multicall3?.address) {
    throw new Error('Multicall contract not found')
  }
  return client.chain.contracts.multicall3.address
}

export function getBlockNumberCall(client: PublicClient) {
  return {
    address: getMulticall3Address(client),
    abi: multicall3BlockNumberAbi,
    functionName: 'getBlockNumber',
    args: [],
  } as const
}

export const hyperEvm = defineChain({
  id: 999,
  name: 'HyperEVM',
  nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.hyperliquid.xyz/evm'],
    },
    public: {
      http: ['https://rpc.hyperliquid.xyz/evm'],
    },
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 13051,
    },
  },
})

export const berachainTestnetcArtio = defineChain({
  id: 80000,
  name: 'Berachain cArtio',
  nativeCurrency: {
    decimals: 18,
    name: 'BERA Token',
    symbol: 'BERA',
  },
  contracts: {
    multicall3: {
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
      blockCreated: 121028,
    },
  },
  rpcUrls: {
    default: {
      http: ['https://woodbeard-eth-cartio.berachain.com/'],
    },
    public: {
      http: ['https://woodbeard-eth-cartio.berachain.com/'],
    },
  },
  blockExplorers: {
    default: { name: 'BeraTrail', url: 'https://80000.testnet.routescan.io/' },
  },
  testnet: true,
})

export const getAccount = (privateKey: Hex) => privateKeyToAccount(privateKey)

export const getChain = (chainId: number) => {
  for (const chain of Object.values(chains)) {
    if (chainId === hyperEvm.id) return hyperEvm

    if ('id' in chain) {
      if (chain.id === chainId) {
        return chain
      } else if (chainId === berachainTestnetcArtio.id) {
        return berachainTestnetcArtio
      } else if (chainId === chains.berachain.id) {
        return chains.berachain
      } else if (chainId === hyperEvm.id) {
        return hyperEvm
      }
    }
  }

  throw new Error(`Chain with id ${chainId} not found`)
}

export const getDebugClient = (chainId: number, rpcUrl: string) => {
  const client = createClient({
    transport: http(rpcUrl),
    chain: getChain(chainId),
  }).extend((client) => ({
    async traceCall(args: TraceCallParameters) {
      return traceCall(client, args)
    },
    async traceTransaction(args: TraceTransactionParameters) {
      return traceTransaction(client, args)
    },
    async traceTransactionCalls(
      hash: `0x${string}`,
      config?: { onlyTopCall?: boolean; withLog?: boolean },
    ) {
      return traceTransactionCalls(client, hash, config)
    },
    async traceTransactionPrestate(
      hash: `0x${string}`,
      config?: { diffMode?: boolean },
    ) {
      return traceTransactionPrestate(client, hash, config)
    },
    async traceTransaction4Byte(hash: `0x${string}`) {
      return traceTransaction4Byte(client, hash)
    },
  }))

  return client
}

export type DebugClient = ReturnType<typeof getDebugClient>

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

export const multicallWithBlock = async <
  const contracts extends readonly unknown[],
  allowFailure extends boolean = true,
>(
  client: PublicClient,
  args: MulticallParameters<contracts, allowFailure>,
) => {
  const blockNumberCall = getBlockNumberCall(client)
  const [blockNumber, ...results] = await client.multicall({
    ...args,
    // @ts-expect-error
    contracts: [blockNumberCall, ...args.contracts],
  })
  return {
    blockNumber: blockNumber as MulticallReturnType<
      (typeof blockNumberCall)[],
      allowFailure
    >[0],
    results: results as MulticallReturnType<contracts, allowFailure>,
  } satisfies {
    blockNumber: MulticallReturnType<
      (typeof blockNumberCall)[],
      allowFailure
    >[0]
    results: MulticallReturnType<contracts, allowFailure>
  }
}
