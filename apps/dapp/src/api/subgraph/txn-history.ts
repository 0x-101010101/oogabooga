import type { Address } from 'viem'
import type { Route, SwapRaw } from './types'

export const getUserSwapEvents = async (
  address: Address,
  first: number,
  skip: number,
): Promise<Route[]> => {
  const result = await querySubgraph<{ swaps: SwapRaw[] }>(
    'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/ob-router-stats-v4-berachain-bartio/1.4/gn', // TODO: add correct url here
    `query ($first: Int, $skip: Int, $address: String)  {
        swaps(first: $first, skip: $skip, orderBy: block_number, orderDirection: desc, where: { sender: $address }) {
            timestamp_,
            sender,
            inputToken,
            outputToken,
            amountOut,
            inputAmount,
            transactionHash_
  			}
		}`,
    { first, skip, address: address.toLowerCase() },
  )

  if (!result) {
    return []
  }

  return result.data?.swaps?.map((r) => ({
    timestamp: Number(r.timestamp_),
    from: r.sender,
    tokenIn: r.inputToken,
    tokenOut: r.outputToken,
    amountIn: BigInt(r.inputAmount),
    amountOut: BigInt(r.amountOut),
    transactionHash: r.transactionHash_,
  }))
}

export const getSwapEvents = async (
  first: number,
  skip: number,
): Promise<Route[]> => {
  const result = await querySubgraph<{ swaps: SwapRaw[] }>(
    'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/ob-router-stats-v4-berachain-bartio/1.4/gn', // TODO: add correct url here
    `query ($first: Int, $skip: Int)  {
        swaps(first: $first, skip: $skip, orderBy: block_number, orderDirection: desc) {
            timestamp_,
            sender,
            inputToken,
            outputToken,
            amountOut,
            inputAmount,
            transactionHash_
  			}
		}`,
    { first, skip },
  )

  if (!result) {
    return []
  }

  return result.data?.swaps?.map((r) => ({
    timestamp: Number(r.timestamp_),
    from: r.sender,
    tokenIn: r.inputToken,
    tokenOut: r.outputToken,
    amountIn: BigInt(r.inputAmount),
    amountOut: BigInt(r.amountOut),
    transactionHash: r.transactionHash_,
  }))
}

export const querySubgraph = async <T>(
  url: string,
  query: string,
  variables: unknown,
): Promise<{ data: T } | undefined> => {
  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({ query, variables }),
    headers: {
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    return undefined
  }

  const { data } = (await response.json()) as { data: T }

  return {
    data,
  }
}

export const getSwapEventByTxnHash = async (
  txnHash: string,
  first: number,
  skip: number,
): Promise<Route[]> => {
  const result = await querySubgraph<{ swaps: SwapRaw[] }>(
    'https://api.goldsky.com/api/public/project_cltj94owozxft01x1fmuj9avx/subgraphs/ob-router-stats-v4-berachain-bartio/1.4/gn', // TODO: add correct url here
    `query ($first: Int, $skip: Int, $txnHash: String)  {
        swaps(first: $first, skip: $skip, orderBy: block_number, orderDirection: desc, where: { transactionHash__contains: $txnHash }) {
            timestamp_,
            sender,
            inputToken,
            outputToken,
            amountOut,
            inputAmount,
            transactionHash_
  			}
		}`,
    { first, skip, txnHash: txnHash.toLowerCase() },
  )

  if (!result) {
    return []
  }

  return result.data.swaps.map((r) => ({
    timestamp: Number(r.timestamp_),
    from: r.sender,
    tokenIn: r.inputToken,
    tokenOut: r.outputToken,
    amountIn: BigInt(r.inputAmount),
    amountOut: BigInt(r.amountOut),
    transactionHash: r.transactionHash_,
  }))
}
