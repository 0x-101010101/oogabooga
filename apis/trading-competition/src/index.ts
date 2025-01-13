import cors from '@elysiajs/cors'
import { createElysiaCore, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT, signerAccount } from './config'
import { registerPlayer } from './service'

logger.init('trading-competition-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)
logger.info(`Starting signer ${signerAccount.address}`)

export const app = createElysiaCore({
  port: PORT,
  logger,
  prefix: '',
})
  .use(cors())
  .group('rewards', (app) =>
    app.guard(
      {
        tags: ['management'],
      },
      (app) =>
        app.post(
          '/register',
          async ({ body: { twitterUsername, user }, error }) => {
            const [e, calldata] = await registerPlayer(
              signerAccount,
              twitterUsername,
              user,
            )
            if (e) {
              return error(422, e)
            }
            return calldata
          },
          {
            body: t.Object({
              twitterUsername: t.String(),
              user: tAddress(),
            }),
          },
        ),
    ),
  )
