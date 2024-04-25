import { getEnvOrThrow } from '@oogabooga/utils'
import { Redis } from '@upstash/redis'

export const redis = new Redis({
  url: getEnvOrThrow('UPSTASH_SUSHISWAP_REDIS_REST_URL'),
  token: getEnvOrThrow('UPSTASH_SUSHISWAP_REDIS_REST_TOKEN'),
})
