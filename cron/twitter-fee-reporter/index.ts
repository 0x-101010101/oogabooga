import { logger } from '@oogabooga/core/logger'
import { createPonderDb } from '@oogabooga/ponder'
import { TwitterApi } from 'twitter-api-v2'
import { Client } from './client'
import {
  DRY_RUN,
  PONDER_DATABASE_URL,
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
  TWITTER_ACCESS_SECRET,
  TWITTER_ACCESS_TOKEN,
  TWITTER_APP_KEY,
  TWITTER_APP_SECRET,
} from './config'

logger.init(
  'twitter-fee-reporter-cron',
  '80094',
  SENTRY_DSN,
  SENTRY_ENVIRONMENT,
)

logger.info('Creating ponder db')

const ponderDb = createPonderDb(PONDER_DATABASE_URL, 'ob-prod')

const api = new TwitterApi({
  appKey: TWITTER_APP_KEY,
  appSecret: TWITTER_APP_SECRET,
  accessToken: TWITTER_ACCESS_TOKEN,
  accessSecret: TWITTER_ACCESS_SECRET,
})

const client = new Client({
  api,
  dryRun: DRY_RUN,
  ponderDb,
})

logger.info('Creating tweet')

client
  .start()
  .then(() => {
    logger.info('Tweet created')
    process.exit(0)
  })
  .catch((e) => {
    logger.error('Error encountered during tweet creation', e)
    process.exit(-1)
  })
