import { safeReliableTry } from '@oogabooga/core'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { _ } from '@oogabooga/core/radash'
import {
  isTwapApiSupportedChainId as isSupportedChainId,
  type TwapTradeHistory,
} from '@oogabooga/twap'
import { formatUnits } from 'viem'
import { OVERRIDE_TOKEN_GATE } from '../config'
import { twapService } from '../services'
import {
  checkBoogaBalanceThreshold,
  getBoogaBalance,
} from '../utils/booga-balance'
import { Errors } from '../utils/error'
import {
  brahmaDeploymentParamsSchema,
  deploymentStatusSchema,
  indexTransactionSchema,
  subscribeToAutomationSchema,
  TwapMetadataSchema,
  userAccountSchema,
  userAutomationsSchema,
  userCancellationSchema,
  userSubAccountSchema,
  userTradesSchema,
  userWithdrawSchema,
} from './schema'

export const twap = new Elysia()
  .decorate({
    twapService,
  })
  .get('/override-booga-flag', async ({ set }) => {
    set.headers['cache-control'] = 'no-store, s-maxage=200'

    return OVERRIDE_TOKEN_GATE
  })
  .group('/user', (user) =>
    user
      .get(
        '/account',
        async ({ set, status, query: { owner, chainId, feeToken } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }

          const [consoleError, consoleAccount] =
            await twapService.fetchExistingBrahmaAccounts(owner, chainId)

          if (consoleError) {
            return status(
              400,
              `[Twap API]: fetch console account ${consoleError.message}`,
            )
          }

          const [precomputeError, precomputedAccount] =
            await twapService.getUserAddress(owner, chainId, feeToken)

          if (precomputeError) {
            return status(
              400,
              `[Twap API]: fetch precomputed account ${precomputeError.message}`,
            )
          }

          const [balanceError, boogaBalance] = await getBoogaBalance(
            owner,
            chainId,
          )
          if (balanceError) {
            return status(
              400,
              `[Twap API]: fetch booga balance ${balanceError.message}`,
            )
          }

          return {
            ...precomputedAccount,
            ...consoleAccount,
            boogaBalance: formatUnits(boogaBalance, 18),
          }
        },
        { query: userAccountSchema },
      )
      .get(
        '/automations',
        async ({
          set,
          status,
          query: { eoa, registryId, status: twapStatus },
        }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [automationsError, automations] =
            await twapService.fetchUserAutomations(
              eoa,
              registryId,
              twapStatus !== 0 ? twapStatus : undefined,
            )

          if (automationsError) {
            logger.error(
              `[Twap API]: ${automationsError.message}`,
              automationsError,
            )
            return status(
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
        async ({ set, status, query: { subscriptionId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [tradesError, trades] =
            await twapService.fetchTWAPTrades(subscriptionId)

          if (tradesError) {
            logger.error(`[Twap API]: ${tradesError.message}`, tradesError)
            return status(
              400,
              `[Twap API]: fetch trades ${tradesError.message}`,
            )
          }

          return trades
        },
        { query: userTradesSchema },
      )
      .get(
        '/full-trade-history',
        async ({
          set,
          status,
          query: { eoa, registryId, status: twapStatus },
        }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [automationsError, automationsResponse] =
            await twapService.fetchUserAutomations(
              eoa,
              registryId,
              twapStatus !== 0 ? twapStatus : undefined,
            )

          if (automationsError) {
            return status(
              400,
              `[Twap API]: fetch automations ${automationsError.message}`,
            )
          }

          const automations = automationsResponse.automations

          const tradeHistoryPromises = automations.map(async (automation) => {
            const [tradesError, trades] = await twapService.fetchTWAPTrades(
              automation.id,
            )
            if (tradesError) {
              return { ...automation, tradeHistory: [] }
            }
            return { ...automation, trades: trades.trades }
          })

          const results = await Promise.all(tradeHistoryPromises)
          return results as TwapTradeHistory[]
        },
        { query: userAutomationsSchema },
      )
      .post(
        '/cancel-metadata',
        async ({ set, status, body }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          const [cancelError, cancelMeta] = await twapService.withdrawAmount(
            body.chainId,
            body.existingConsoleAddress,
            body.eoa,
            body.subAccountAddress,
            body.consoleAddress,
            body.targetToken,
            body.allocatedToken,
          )

          if (cancelError) {
            logger.error(`[Twap API]: ${cancelError.message}`, cancelError)
            return status(400, `[Twap API]: cancel twap ${cancelError.message}`)
          }

          return cancelMeta
        },
        { body: userCancellationSchema },
      )
      .post(
        '/withdraw',
        async ({ set, status, body }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(body.chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }

          const [withdrawError, result] =
            await twapService.withdrawFromConsoleAccount(
              body.consoleAddress,
              body.chainId,
              body.eoa,
              body.token,
              BigInt(body.amount),
            )

          if (withdrawError) {
            return status(
              400,
              `[Twap API]: Withdraw failed - ${withdrawError.message}`,
            )
          }

          return result
        },
        { body: userWithdrawSchema },
      ),
  )
  .group('/generate', (user) =>
    user
      .get(
        '/get-new-account-subscription-meta',
        async ({ set, status, query }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(query.chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }

          const [parseError, parsedMetadata] = _.try(() =>
            TwapMetadataSchema.safeParse(JSON.parse(query.metadata)),
          )()

          if (parseError) {
            logger.error(`[Twap API] ${parseError.message}`, parseError)
            return status(
              400,
              `[Twap API]: failed to parse metadata ${parseError.message}`,
            )
          }

          if (!parsedMetadata.data) {
            return status(400, `[Twap API]: parsed metadata is undefined`)
          }

          const [boogaBalanceError, meetsBoogaThreshold] =
            await checkBoogaBalanceThreshold(query.eoa, query.chainId)

          if (boogaBalanceError) {
            return status(
              400,
              `[Twap API]: fetch booga balance ${boogaBalanceError.message}`,
            )
          }

          if (!meetsBoogaThreshold) {
            return {
              error: Errors.InsufficientBooga as const,
              signaturePayload: null,
              subAccountPolicyCommit: null,
              subscriptionDraftID: null,
            }
          }

          const [metaError, metaData] = await twapService.generateSubAccount(
            query.eoa,
            query.chainId,
            query.feeToken,
            BigInt(query.feeEstimate),
            query.inputToken,
            BigInt(query.inputAmount),
            BigInt(query.perIterationAmount),
            query.outputToken,
            BigInt(query.outputAmount),
            parsedMetadata.data,
            query.precomputedAddress,
          )
          if (metaError) {
            logger.error(`[Twap API]: ${metaError.message}`, metaError)
            return status(
              400,
              `[Twap API]: new subscription ${metaError.message}`,
            )
          }

          return { error: null, ...metaData }
        },
        { query: userSubAccountSchema },
      )
      .get(
        '/get-existing-account-subscription-meta',
        async ({ set, status, query }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(query.chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }

          const [boogaBalanceError, meetsBoogaThreshold] =
            await checkBoogaBalanceThreshold(query.eoa, query.chainId)

          if (boogaBalanceError) {
            return status(
              400,
              `[Twap API]: fetch booga balance ${boogaBalanceError.message}`,
            )
          }

          if (!meetsBoogaThreshold) {
            return {
              error: Errors.InsufficientBooga as const,
              to: null,
              value: null,
              data: null,
            }
          }

          const [parseError, parsedMetadata] = _.try(() =>
            TwapMetadataSchema.safeParse(JSON.parse(query.metadata)),
          )()

          if (parseError) {
            logger.error(`[Twap API] ${parseError.message}`, parseError)
            return status(
              400,
              `[Twap API]: failed to parse metadata ${parseError.message}`,
            )
          }

          if (!parsedMetadata.data) {
            return status(400, `[Twap API]: parsed metadata is undefined`)
          }

          const [metaError, metaData] =
            await twapService.subscribeToAutomationWithExistingConsole(
              query.eoa,
              query.chainId,
              BigInt(query.feeEstimate),
              query.inputToken,
              BigInt(query.inputAmount),
              BigInt(query.perIterationAmount),
              query.outputToken,
              BigInt(query.outputAmount),
              parsedMetadata.data,
              query.existingConsoleAddress,
            )
          if (metaError) {
            logger.error(`[Twap API]: ${metaError.message}`, metaError)
            return status(
              400,
              `[Twap API]: existing subscription ${metaError.message}`,
            )
          }

          return { error: null, ...metaData }
        },
        { query: subscribeToAutomationSchema },
      ),
  )
  .group('/deploy', (user) =>
    user
      .post(
        '/sub-account',
        async ({ set, status, body }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(body.chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }

          const [boogaBalanceError, meetsBoogaThreshold] =
            await checkBoogaBalanceThreshold(body.eoa, body.chainId)

          if (boogaBalanceError) {
            return status(
              400,
              `[Twap API]: fetch booga balance ${boogaBalanceError.message}`,
            )
          }

          if (!meetsBoogaThreshold) {
            return {
              taskId: null,
              error: Errors.InsufficientBooga as const,
            }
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
            )

          if (deploymentError) {
            logger.error(
              `[Twap API]: ${deploymentError.message}`,
              deploymentError,
            )
            return status(
              400,
              `[Twap API]: account deployment ${deploymentError.message}`,
            )
          }

          return { error: null, ...deployment }
        },
        { body: brahmaDeploymentParamsSchema },
      )
      .get(
        '/status',
        async ({ set, status, query: { taskId, chainId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }
          const [pollingError, pollStatus] =
            await twapService.pollDeploymentStatus(taskId, chainId)

          if (pollingError) {
            logger.error(`[Twap API]: ${pollingError.message}`, pollingError)
            return status(
              400,
              `[Twap API]: deployment status ${pollingError.message}`,
            )
          }
          return pollStatus
        },
        { query: deploymentStatusSchema },
      )
      .post(
        '/index-transaction',
        async ({ set, status, body: { txHash, chainId } }) => {
          set.headers['cache-control'] = 'no-store, s-maxage=200'

          if (!isSupportedChainId(chainId)) {
            return status(400, '[Twap API]: invalid chainId')
          }
          // retry if too soon after txnHash is generated (which can happen)
          const [retryError, _] = await safeReliableTry(
            async () => twapService.indexTransaction(txHash, chainId),
            { times: 5, delay: 2000 },
          )

          if (retryError) {
            return status(
              400,
              `[Twap API]: index transaction ${retryError.message}`,
            )
          }
          return { isIndexed: true }
        },
        { body: indexTransactionSchema },
      ),
  )
