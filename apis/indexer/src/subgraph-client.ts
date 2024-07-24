import { logger } from '@oogabooga/utils'
import { CHAIN_ID, GRAPH_URL } from './config.ts'
import type { Route, RouteRaw } from './types.ts'

export const fetchRouteEvents = async (
  first: number,
  skip: number,
): Promise<Route[]> => {
  const { routes } = await querySubgraph(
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
    					to
  					}
				}`,
    { first, skip },
  )

  return routes.map((r) => ({
    id: r.id,
    blockNumber: BigInt(r.block_number),
    timestamp: Number(r.timestamp_),
    from: r.from,
    tokenIn: r.tokenIn,
    tokenOut: r.tokenOut,
    amountIn: BigInt(r.amountIn),
    amountOut: BigInt(r.amountOut),
    to: r.to,
  }))
}

export const querySubgraph = async (
  query: string,
  variables: unknown,
): Promise<{ routes: RouteRaw[] }> => {
  try {
    const response = await fetch(GRAPH_URL[CHAIN_ID], {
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
      return { routes: [] }
    }

    const { data } = await response.json()

    return data
  } catch (e) {
    logger.error('Failed to query subgraph', e)
    return {
      routes: [],
    }
  }
}
