import Redis from 'ioredis'
import { PUBLISHER_REDIS_URL } from './config'

export const publisher = new Redis(PUBLISHER_REDIS_URL)
