import { getEnvVarsWithBase, zPort } from '@oogabooga/config-manager'
import { z } from '@oogabooga/core/zod'
import { createCoreDb } from '@oogabooga/database'
import { ChainId } from '@oogabooga/graph'
import { http, createPublicClient } from 'viem'
import { berachain } from 'viem/chains'

export const {
  NODE_ENV,
  PORT,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  CORE_DB_URL,
  S3_ACCESS_KEY_ID,
  S3_SECRET_ACCESS_KEY,
} = getEnvVarsWithBase({
  CORE_DB_URL: z.string().url(),
  PORT: zPort(82),
  S3_ACCESS_KEY_ID: z.string(),
  S3_SECRET_ACCESS_KEY: z.string(),
})

export const db = createCoreDb(CORE_DB_URL)
export const chainClient = createPublicClient({
  chain: berachain,
  transport: http(),
})

export const DEFAULT_CHAIN_ID = ChainId.BERACHAIN.toString()
export const S3_ENDPOINT =
  'https://2637e0c0688ba6afa76d206add893334.r2.cloudflarestorage.com'
export const IMAGE_DOMAIN = 'https://images.oogabooga.io'

export const s3 = new Bun.S3Client({
  endpoint: S3_ENDPOINT,
  accessKeyId: S3_ACCESS_KEY_ID,
  secretAccessKey: S3_SECRET_ACCESS_KEY,
  bucket: 'tokens',
})
