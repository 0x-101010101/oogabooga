import { Elysia } from '@oogabooga/core/elysia'
import { isTwapApiSupportedChainId as isSupportedChainId } from '@oogabooga/twap'
import { twapService } from '../services'
import {
  brahmaDeploymentParamsSchema,
  deploymentStatusSchema,
  existingAccountSchema,
  indexTransactionSchema,
  subscribeToAutomationSchema,
  userAccountSchema,
  userAutomationsSchema,
  userSubAccountSchema,
  userTradesSchema,
  userWithdrawSchema,
} from './schema'

// TO-DO  better endpoint naming.
export const twap = new Elysia()
  .decorate({
    twapService,
  })
  .group('/user', (user) =>
    user
      .get(
        '/precompute-account',
        async ({ set, error, query: { owner, chainId, feeToken } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(chainId)) {
            return error(400, '[Twap API]: invalid chainId')
          }

          const [accErr, account] = await twapService.getUserAddress(
            owner,
            chainId,
            feeToken,
          )
          if (accErr)
            return error(400, `[Twap API]: fetch new account ${accErr.message}`)

          return account
        },
        { query: userAccountSchema },
      )
      .get(
        '/account',
        async ({ set, error, query: { eoa, chainId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [accErr, account] =
            await twapService.fetchExistingBrahmaAccounts(eoa, chainId)

          if (accErr) {
            return error(
              400,
              `[Twap API]: fetch existing account ${accErr.message}`,
            )
          }

          return account
        },
        { query: existingAccountSchema },
      )
      .get(
        '/automations',
        async ({ set, error, query: { eoa, registryId, status } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [automationsError, automations] =
            await twapService.fetchUserAutomations(
              eoa,
              registryId,
              status !== 0 ? status : undefined,
            )

          if (automationsError) {
            return error(
              400,
              `[Twap API]: fetch automatios ${automationsError.message}`,
            )
          }

          return automations
        },
        { query: userAutomationsSchema },
      )
      .get(
        '/trade-history',
        async ({ set, error, query: { subscriptionId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [tradesError, trades] =
            await twapService.fetchTWAPTrades(subscriptionId)

          if (tradesError) {
            return error(400, `[Twap API]: fetch trades ${tradesError.message}`)
          }

          return trades
        },
        { query: userTradesSchema },
      )
      .get(
        '/get-cancel-metadata',
        async ({ set, error, query }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [cancelError, cancelMeta] = await twapService.withdrawAmount(
            query.chainId,
            query.existingConsoleAddress,
            query.eoa,
            query.subAccountAddress,
            query.consoleAddress,
            query.targetToken,
            query.allocatedToken,
          )

          if (cancelError) {
            return error(400, `[Twap API]: cancel twap ${cancelError.message}`)
          }

          return cancelMeta
        },
        { query: userWithdrawSchema },
      ),
  )
  .group('/generate', (user) =>
    user
      .get(
        '/get-new-account-subscription-meta',
        async ({ set, error, query }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(query.chainId)) {
            return error(400, '[Twap API]: invalid chainId')
          }

          const [metaError, metaData] = await twapService.generateSubAccount(
            query.eoa,
            query.chainId,
            query.feeToken,
            query.feeEstimate,
            query.inputToken,
            query.inputAmount,
            query.perIterationAmount,
            query.outputToken,
            query.outputAmount,
            JSON.parse(query.metadata),
            query.precomputedAddress,
          )
          if (metaError) {
            return error(
              400,
              `[Twap API]: new subscription ${metaError.message}`,
            )
          }

          return metaData
        },
        { query: userSubAccountSchema },
      )
      .get(
        '/get-existing-account-subscription-meta',
        async ({ set, error, query }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(query.chainId)) {
            return error(400, '[Twap API]: invalid chainId')
          }

          const [metaError, metaData] =
            await twapService.subscribeToAutomationWithExistingConsole(
              query.eoa,
              query.chainId,
              query.feeEstimate,
              query.inputToken,
              query.inputAmount,
              query.perIterationAmount,
              query.outputToken,
              query.outputAmount,
              JSON.parse(query.metadata),
              query.existingConsoleAddress,
            )
          if (metaError) {
            return error(
              400,
              `[Twap API]: existing subscription ${metaError.message}`,
            )
          }

          return metaData
        },
        { query: subscribeToAutomationSchema },
      ),
  )
  .group('/deploy', (user) =>
    user
      .post(
        '/sub-account',
        async ({ set, error, body }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(body.chainId)) {
            return error(400, '[Twap API]: invalid chainId')
          }

          const [deploymentError, deployment] =
            await twapService.deploySubAccount(
              body.eoa,
              body.chainId,
              body.feeToken,
              body.feeEstimate,
              body.inputToken,
              body.inputAmount,
              body.feeEstimateSignature,
              body.subAccountPolicyCommit,
              body.subscriptionDraftID,
              body.userSignature,
              body.metadata ? JSON.parse(body.metadata) : {},
            )

          if (deploymentError) {
            return error(
              400,
              `[Twap API]: account deployment ${deploymentError.message}`,
            )
          }

          return deployment
        },
        { body: brahmaDeploymentParamsSchema },
      )
      .get(
        '/status',
        async ({ set, error, query: { taskId, chainId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(chainId)) {
            return error(400, '[Twap API]: invalid chainId')
          }

          const [pollingError, status] = await twapService.pollDeploymentStatus(
            taskId,
            chainId,
          )
          if (pollingError) {
            return error(
              400,
              `[Twap API]: deployment status ${pollingError.message}`,
            )
          }
          return status
        },
        { query: deploymentStatusSchema },
      )
      .get(
        '/index-transaction',
        async ({ set, error, query: { txHash, chainId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(chainId)) {
            return error(400, '[Twap API]: invalid chainId')
          }
          const [indexError, indexResult] = await twapService.indexTransaction(
            txHash,
            chainId,
          )

          if (indexError) {
            return error(
              400,
              `[Twap API]: index transaction ${indexError.message}`,
            )
          }

          return indexResult
        },
        { query: indexTransactionSchema },
      ),
  )
