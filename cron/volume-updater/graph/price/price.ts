import { chunkArray, safeError, safeResult, safeTry } from '@oogabooga/core'
import { gql } from 'graphql-request'
import { type Address, isAddressEqual } from 'viem'
import { configMap, type VolumeCronChainId } from '../../config'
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

  if (error) return safeError(error)

  return safeResult(
    results.reduce(
      (acc: TokenPrice[], res) => acc.concat(res.getTokenPrices),
      [],
    ),
  )
}

export const getTokenPrice = async (
  token: Address,
  chainId: VolumeCronChainId,
) => {
  const publicAPIClient = configMap[chainId].routerAPIClient
  const { data: tokenPrices, error: pricesError } =
    await publicAPIClient.v1.prices.get({
      query: {
        currency: 'USD',
      },
    })

  if (pricesError) return safeError(new Error(pricesError.value))
  const entry = tokenPrices.find((e) => isAddressEqual(token, e.address))

  if (!entry) return safeError(new Error('Token price not found'))
  return safeResult(entry.price)
}
