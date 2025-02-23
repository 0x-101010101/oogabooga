import { GraphQLClient } from 'graphql-request'
import { CODEX_API_KEY } from '../config'

export const CODEX_BASE_URL = 'https://graph.codex.io/graphql'
export const CODEX_PRICE_ENDPOINT = `${CODEX_BASE_URL}/getTokenPrices`

export const client = new GraphQLClient(CODEX_BASE_URL, {
  headers: {
    'Content-Type': 'application/json',
    Authorization: `${CODEX_API_KEY}`,
  },
})
