import { reliableFetchJson } from '@oogabooga/core'
import { z } from '@oogabooga/core/zod'
import { Address as zAddress } from 'abitype/zod'
import { gql } from 'graphql-request'
import { getTokenUnique } from './getTokens'

interface Pool {
  id: string
  baseToken: { id: string }
  pandaToken: { id: string }
}

const SUBGRAPH_URL =
  'https://api.goldsky.com/api/public/project_clpx84oel0al201r78jsl0r3i/subgraphs/kodiak-panda-berachain-mainnet/latest/gn'

// Schema for individual pool
const poolSchema = z.object({
  id: zAddress,
  baseToken: z.object({ id: zAddress }),
  pandaToken: z.object({ id: zAddress }),
})

// Schema for the GraphQL response
const responseSchema = z.object({
  data: z.object({
    basePools: z.array(poolSchema),
    // pandaPools: z.array(poolSchema),
  }),
})

// GraphQL query with variables for fetching pools for multiple token IDs
const fetchPoolsQuery = gql`
  query FetchPools($tokenIds: [ID!]!, $first: Int!, $skipBase: Int!, $skipPanda: Int!) {
    basePools: pandaPools(first: $first, skip: $skipBase, where: { pandaToken_: { id_in: $tokenIds } }) {
      id
      baseToken { id }
      pandaToken { id }
    }
   
  }
`

/**
 * Fetch pools for multiple token IDs in a single query, handling pagination and removing duplicates.
 * @param tokenIds Array of token IDs to fetch pools for.
 * @returns Array of unique pools.
 */
const fetchPoolsForTokens = async (tokenIds: string[]): Promise<Pool[]> => {
  const poolMap = new Map<string, Pool>()
  const batchSize = 1000
  let skipBase = 0
  const skipPanda = 0
  let hasMoreBase = true

  while (hasMoreBase) {
    const variables = {
      tokenIds: tokenIds.map((id) => id.toLowerCase()),
      first: batchSize,
      skipBase,
      skipPanda,
    }

    const [err, result] = await reliableFetchJson(
      responseSchema,
      new Request(SUBGRAPH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: fetchPoolsQuery, variables }),
      }),
    )

    if (err || !result) {
      console.error('Error fetching pools:', err)
      break
    }

    const basePools: Pool[] = result.data?.basePools || []
    basePools.forEach((pool) => poolMap.set(pool.id, pool))

    hasMoreBase = basePools.length === batchSize
    if (hasMoreBase) skipBase += batchSize
  }

  return Array.from(poolMap.values())
}

/**
 * Main function to demonstrate usage.
 */
const main = async () => {
  const uniqueTokenAddresses = await getTokenUnique()
  const tokenSet = new Set(
    uniqueTokenAddresses.map((addr) => addr.toLowerCase()),
  )

  try {
    const allPools = await fetchPoolsForTokens(uniqueTokenAddresses)
    console.log('Fetched pools:', allPools)
    console.log('Total pools:', allPools.length)
  } catch (error) {
    console.error('Error fetching pools:', error)
  }
}

main()
