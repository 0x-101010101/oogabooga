import { auth } from '@oogabooga/auth'
import { safeTry } from '@oogabooga/core'
import { createElysiaCore, t, tAddress } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { and, coreSchema, desc, eq, sum } from '@oogabooga/database'
import { PORT, SENTRY_DSN, SENTRY_ENVIRONMENT } from './config'
import { coreDb, db } from './db'
import { oogabucksHoldings } from './ooga-bucks-holdings'
import { createNotification, deleteNotification } from './service'

logger.init('info-api', 'N/A', SENTRY_DSN, SENTRY_ENVIRONMENT)

export const TOTAL_FEES_ALLOCATION = 10_000_000

export const app = createElysiaCore({
  logger,
  prefix: '/info',
  swaggerOptions: {
    documentation: {
      components: {
        securitySchemes: {
          bearer: {
            type: 'http',
            scheme: 'bearer',
          },
        },
      },
    },
  },
})
  .decorate({
    db,
    coreDb,
  })
  .get('/notifications', async ({ db, set }) => {
    try {
      set.headers['cache-control'] = 'no-cache'
      const res = await db.query.notificationBanners.findMany()

      if (!res) {
        logger.error('Failed to fetch notification banners')
        return []
      }

      return res
    } catch (e) {
      logger.error(JSON.stringify(e))
      return []
    }
  })
  .group('/admin', (app) =>
    app.guard(
      {
        tags: ['admin'],
        detail: {
          security: [{ bearer: [] }],
        },
      },
      (app) =>
        app
          .use(auth(db))
          .post(
            '/create',
            async ({ db, body: { header, message } }) => {
              return createNotification(db, header, message)
            },
            {
              body: t.Object({
                header: t.String(),
                message: t.String(),
              }),
            },
          )
          .post(
            '/delete',
            async ({ db, body: { id } }) => {
              return deleteNotification(db, id)
            },
            {
              body: t.Object({
                id: t.Numeric(),
              }),
            },
          ),
    ),
  )
  .group('/fees', (app) =>
    app
      .get(
        '/user-volume',
        async ({ error, query: { address } }) => {
          const [userFeesError, userFeeVolumes] = await safeTry(
            coreDb
              .select({
                user: coreSchema.feesData.txFrom,
                totalFees: sum(coreSchema.feesData.totalFee),
              })
              .from(coreSchema.feesData)
              .groupBy(coreSchema.feesData.txFrom),
          )

          if (userFeesError) {
            return error(400, `error getting total volume, ${userFeesError}`)
          }
          return userFeeVolumes.find(
            (u) => u.user.toLowerCase() === address.toLowerCase(),
          )
        },
        {
          query: t.Object({
            address: tAddress(),
          }),
        },
      )
      // need to implement ooga bucks.
      // OB bucks holders are in the csv in this directory
      .get(
        '/user-reward',
        async ({ error, query: { address } }) => {
          const [totalFeesVolError, totalFeesVolume] = await safeTry(
            coreDb
              .select({ globalTotal: sum(coreSchema.feesData.totalFee) })
              .from(coreSchema.feesData),
          )

          if (totalFeesVolError) {
            return error(
              400,
              `error getting total volume, ${totalFeesVolError}`,
            )
          }
          const globalTotal = Number(totalFeesVolume[0].globalTotal)
          const [userFeesVolError, userFeesVolume] = await safeTry(
            coreDb
              .select({ userTotal: sum(coreSchema.feesData.totalFee) })
              .from(coreSchema.feesData)
              .where(
                eq(coreSchema.feesData.txFrom, address.toLowerCase() as any),
              ),
          )

          if (userFeesVolError) {
            return error(400, `error getting user volume, ${userFeesVolume}`)
          }

          const userTotal = Number(userFeesVolume[0].userTotal)
          if (!userTotal || !globalTotal) {
            return error(400, 'no fees volume found for user')
          }
          // if im write we need to get the users ratio of their
          // volume over total fees volume and use this as their portion of the
          // 10 mil total allocation
          const reward =
            globalTotal > 0
              ? (userTotal / globalTotal) * TOTAL_FEES_ALLOCATION
              : 0

          return {
            user: address,
            globalTotal,
            userTotal,
            reward,
          }
        },
        {
          query: t.Object({
            address: tAddress(),
          }),
        },
      )
      .get(
        '/ooga-bucks-rewards',
        async ({ error, query: { address } }) => {
          try {
            const totalBalance = oogabucksHoldings.reduce(
              (acc, record) => acc + Number(record.Balance),
              0,
            )
            const userRecord = oogabucksHoldings.find(
              (rec) =>
                rec.HolderAddress.toLowerCase() === address.toLowerCase(),
            )
            if (!userRecord) {
              return error(
                404,
                `No Ooga Bucks record found for address ${address}`,
              )
            }
            const userBalance = Number(userRecord.Balance)
            const weightedUser = userBalance * 6.9
            const weightedTotal = totalBalance * 6.9

            const ratio = weightedTotal > 0 ? weightedUser / weightedTotal : 0
            const reward = ratio * (TOTAL_FEES_ALLOCATION - weightedTotal) // adjust this to be TOTAL_ALLOCATION - TOTAL OB HOLDINGS

            return {
              user: address,
              userBalance,
              totalBalance,
              ratio,
              reward,
            }
          } catch (e: any) {
            return error(
              500,
              `Error processing token holdings data: ${e.message}`,
            )
          }
        },
        {
          query: t.Object({
            address: tAddress(),
          }),
        },
      )
      .get('/user-fee-volume-ranking', async ({ error }) => {
        const [queryError, userFeeVolumes] = await safeTry(
          coreDb
            .select({
              totalFeeVolume: sum(coreSchema.feesData.totalFee),
              totalExecutorVolume: sum(coreSchema.feesData.executorFeeInUsd),
              totalPositiveSlippageVolume: sum(
                coreSchema.feesData.positiveSlippageInUsd,
              ),
            })
            .from(coreSchema.feesData)
            .groupBy(coreSchema.feesData.txFrom)
            .orderBy(desc(sum(coreSchema.feesData.totalFee))),
        )

        if (queryError) {
          return error(
            400,
            `Error getting user fee volumes: ${queryError.message}`,
          )
        }

        const totalfeeSumUsd = userFeeVolumes.reduce((acc, row) => {
          return acc + Number(row.totalFeeVolume)
        }, 0)

        const totalExecutorFeeSumUsd = userFeeVolumes.reduce((acc, row) => {
          return acc + Number(row.totalExecutorVolume)
        }, 0)

        const totalPositiveSlippageFeeSumUsd = userFeeVolumes.reduce(
          (acc, row) => {
            return acc + Math.abs(Number(row.totalPositiveSlippageVolume))
          },
          0,
        )
        return {
          totalfeeSumUsd,
          totalExecutorFeeSumUsd,
          totalPositiveSlippageFeeSumUsd,
          userFeeVolumes,
        }
      })
      .get('/user-fee-volume-by-asset', async ({ error }) => {
        const [queryError, assetFeeVolumes] = await safeTry(
          coreDb
            .select({
              asset: coreSchema.feesData.outputToken,
              totalFeeVolume: sum(coreSchema.feesData.totalFee),
            })
            .from(coreSchema.feesData)
            .groupBy(coreSchema.feesData.outputToken)
            .orderBy(desc(sum(coreSchema.feesData.totalFee))),
        )

        if (queryError) {
          return error(
            400,
            `Error getting asset fee volumes: ${queryError.message}`,
          )
        }

        const summ = assetFeeVolumes.reduce((acc, row) => {
          return acc + Number(row.totalFeeVolume)
        }, 0)
        return {
          summ,
          assetFeeVolumes,
        }
      })
      .get(
        '/user-fee-entries',
        async ({ query: { address }, error }) => {
          const [queryError, userFeeEntries] = await safeTry(
            coreDb
              .select({
                totalFee: coreSchema.feesData.totalFee,
                address: coreSchema.feesData.txFrom,
                txhash: coreSchema.feesData.txnHash,
                asset: coreSchema.feesData.outputToken,
              })
              .from(coreSchema.feesData)
              .where(and(eq(coreSchema.feesData.txFrom, address)))
              .orderBy(desc(coreSchema.feesData.totalFee)),
          )

          if (queryError) {
            return error(
              400,
              `Error getting user fee entries: ${queryError.message}`,
            )
          }

          return userFeeEntries
        },
        {
          query: t.Object({
            address: tAddress(),
          }),
        },
      ),
  )
  .listen(PORT)

logger.info(`Server is running on port ${PORT}`)

export type InfoApi = typeof app
