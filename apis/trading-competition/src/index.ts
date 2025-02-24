import cors from '@elysiajs/cors'
import { createElysiaCore, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT, signerAccount } from './config'
import {
  registerPlayer,
  registerTwitterUser,
  requestTwitterAuth,
} from './service'

logger.init('trading-competition-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)
logger.info(`Starting signer ${signerAccount.address}`)

export const app = createElysiaCore({
  logger,
  prefix: '',
})
  .use(cors())
  .post(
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
  )
  .group('/twitter', (app) =>
    app
      .post(
        '/request',
        async ({ body: { callbackUrl } }) => requestTwitterAuth(callbackUrl),
        {
          body: t.Object({
            callbackUrl: t.String(),
          }),
        },
      )
      .post(
        '/register',
        async ({ body: { oauth_token, oauth_verifier, address }, error }) => {
          const [e, res] = await registerTwitterUser(
            oauth_token,
            oauth_verifier,
            address,
          )
          if (e) {
            return error(422, e)
          }
          return res
        },
        {
          body: t.Object({
            oauth_token: t.String(),
            oauth_verifier: t.String(),
            address: tAddress(),
          }),
        },
      ),
  )
  .listen(PORT)

export type CompetitionApi = typeof app
