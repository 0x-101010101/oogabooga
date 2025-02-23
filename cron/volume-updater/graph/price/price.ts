import { chunkArray, safeErrorStr, safeResult, safeTry } from '@oogabooga/core'
import { gql } from 'graphql-request'
import { client } from '../../constants/constants'
import type { TGetTokenPrices, TokenPrice } from './types'

export async function getTokenPrices(inputs: TGetTokenPrices[]) {
  const query = gql`
    query getTokenPrices($inputs: [GetPriceInput]) {
      getTokenPrices(inputs: $inputs) {
        address
        networkId
        priceUsd
      }
    }
  `
  // Split the inputs array into chunks of 25.
  // max response from codex = 25
  const chunks = chunkArray(inputs, 25)
  const promises = chunks.map((chunk) => {
    const variables = {
      inputs: chunk.map((input) => ({
        address: input.address.toLowerCase(),
        networkId: input.networkId,
        timestamp: input.timestamp,
      })),
    }
    return client.request(query, variables) as Promise<{
      getTokenPrices: TokenPrice[]
    }>
  })

  const [error, results] = await safeTry<{ getTokenPrices: TokenPrice[] }[]>(
    Promise.all(promises),
  )
  if (error) return safeErrorStr('Failed to fetch Token prices')

  return safeResult(
    results
      .reduce((acc: TokenPrice[], res) => acc.concat(res.getTokenPrices), [])
      .filter((i) => i !== null),
  )
}
