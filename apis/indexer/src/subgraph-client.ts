import { logger } from '@oogabooga/utils'
import { CHAIN_ID, GRAPH_URL, GRAPH_URL_OB } from './config'
import type { Route, RouteRaw, SwapRaw } from './types'

export const fetchRouteEvents = async (
  first: number,
  skip: number,
): Promise<Route[]> => {
  const result = await querySubgraph<{ routes: RouteRaw[] }>(
    GRAPH_URL[CHAIN_ID],
    `query ($first: Int, $skip: Int)  {
  					routes(first: $first, skip: $skip, orderBy: block_number, orderDirection: asc) {
    					id
    					block_number
    					timestamp_
    					from
    					tokenIn
    					tokenOut
    					amountIn
    					amountOut
  					}
				}`,
    { first, skip },
  )

  if (!result) {
    return []
  }

  return result.data.routes.map((r) => ({
    id: r.id,
    blockNumber: BigInt(r.block_number),
    timestamp: Number(r.timestamp_),
    from: r.from,
    tokenIn: r.tokenIn,
    tokenOut: r.tokenOut,
    amountIn: BigInt(r.amountIn),
    amountOut: BigInt(r.amountOut),
  }))
}

export const fetchOBSwapEvents = async (
  first: number,
  skip: number,
): Promise<Route[]> => {
  const result = await querySubgraph<{ swaps: SwapRaw[] }>(
    GRAPH_URL_OB[CHAIN_ID],
    `query ($first: Int, $skip: Int)  {
        swaps(first: $first, skip: $skip, orderBy: block_number, orderDirection: asc) {
            id,
            block_number,
            timestamp_,
            sender,
            inputToken,
            outputToken,
            amountOut,
            inputAmount,
  			}
		}`,
    { first, skip },
  )

  if (!result) {
    return []
  }

  return result.data.swaps.map((r) => ({
    id: r.id,
    blockNumber: BigInt(r.block_number),
    timestamp: Number(r.timestamp_),
    from: r.sender,
    tokenIn: r.inputToken,
    tokenOut: r.outputToken,
    amountIn: BigInt(r.inputAmount),
    amountOut: BigInt(r.amountOut),
  }))
}

export const querySubgraph = async <T>(
  url: string,
  query: string,
  variables: unknown,
): Promise<{ data: T } | undefined> => {
  try {
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify({ query, variables }),
      headers: {
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      logger.warning(
        `Fetching graph data failed ${response.status} ${response.statusText}`,
      )
      return undefined
    }

    const { data } = (await response.json()) as { data: T }

    return {
      data,
    }
  } catch (e) {
    logger.error('Failed to query subgraph', e)
    return undefined
  }
}
