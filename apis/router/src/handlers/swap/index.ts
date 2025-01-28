import { globalConfigs } from '@oogabooga/config-manager'
import { isSameAddress, toLowerCaseAddress } from '@oogabooga/core'
import { Elysia } from '@oogabooga/core/elysia'
import { logger } from '@oogabooga/core/logger'
import { SwapService } from '@oogabooga/router'
import {
  BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET,
  OB_EXECUTOR_ADDRESS,
  OB_ROUTER_ADDRESS,
} from 'sushi/config'
import { zeroAddress } from 'viem'
import swapRequestStatistics, {
  ResponseRejectReason,
} from '../../SwapRequestStatistics'
import {
  CHAIN_ID,
  MAX_TIME_WITHOUT_NETWORK_UPDATE,
  NODE_ENV,
} from '../../config'
import { routerProvider } from '../../services'
import { querySwapSchema } from './schema'

const routerAddress = OB_ROUTER_ADDRESS[CHAIN_ID]
const executorAddress = OB_EXECUTOR_ADDRESS[CHAIN_ID]

export const swapController = new Elysia({
  prefix: '/swap/v1', // Static prefix
})
  .decorate({
    routerProvider,
  })
  .get(
    '', // Dynamic path component
    async ({
      query: {
        amount,
        tokenIn: _tokenIn,
        tokenOut: _tokenOut,
        to,
        maxSlippage,
        liquidityProviders = [],
      },
      set,
      routerProvider,
      error,
    }) => {
      set.headers['cache-control'] = 's-maxage=1, stale-while-revalidate=6'

      const statistics = swapRequestStatistics.requestProcessingStart()

      if (
        routerProvider.extractorClient.lastUpdatedTimestamp +
          MAX_TIME_WITHOUT_NETWORK_UPDATE <
        Date.now()
      ) {
        logger.error(
          `No data gathered for ${MAX_TIME_WITHOUT_NETWORK_UPDATE}ms`,
        )
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.NO_FRESH_DATA,
        )
        return error(500, `Network ${CHAIN_ID} data timeout`)
      }

      const tokenIn = await routerProvider.extractorClient.getToken(_tokenIn)
      const tokenOut = await routerProvider.extractorClient.getToken(_tokenOut)

      if (!tokenIn || !tokenOut) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNSUPPORTED_TOKENS,
        )
        return error(
          422,
          `Unknown token ${tokenIn === undefined ? _tokenIn : _tokenOut}`,
        )
      }

      const isTradingCompetition =
        to &&
        globalConfigs[NODE_ENV].tradingCompetitionContractDomain.chain.id ===
          CHAIN_ID &&
        isSameAddress(
          to,
          globalConfigs[NODE_ENV].tradingCompetitionContractDomain.contract,
        )
      if (isTradingCompetition) {
        const allowedTokenAddresses = [
          zeroAddress,
          ...BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET[
            CHAIN_ID
          ].map(({ address }) => address),
        ]
        if (
          !allowedTokenAddresses.find(
            (address) =>
              toLowerCaseAddress(address) ===
              toLowerCaseAddress(tokenIn.address),
          ) ||
          !allowedTokenAddresses.find(
            (address) =>
              toLowerCaseAddress(address) ===
              toLowerCaseAddress(tokenOut.address),
          )
        ) {
          swapRequestStatistics.requestRejected(
            ResponseRejectReason.UNSUPPORTED_TOKENS,
          )
          return error(
            422,
            `Token is not supported due to Trade-A-Thon period ${tokenIn === undefined ? _tokenIn : _tokenOut}`,
          )
        }
      }

      try {
        const swapResult = await SwapService.swap({
          chainId: CHAIN_ID,
          routerProvider,
          tokenIn,
          tokenOut,
          amountIn: amount,
          to,
          routerAddress,
          executorAddress,
          maxSlippage: maxSlippage ?? 0.02,
          referralCode: 1,
          liquidityProviders,
          config: isTradingCompetition
            ? {
                customBases:
                  BASES_TO_CHECK_TRADES_AGAINST_TRADING_COMPETITION_SUBSET[
                    CHAIN_ID
                  ],
              }
            : undefined,
        })

        swapRequestStatistics.requestWasProcessed(statistics, true)

        if (swapResult.status === 'NoWay') {
          return swapResult
        }

        if (swapResult.hasExecutionArgs) {
          return {
            status: swapResult.status,
            ...swapResult.routeMetadata,
            hasExecutionArgs: true,
            routerAddr: swapResult.routerAddr,
            routerArgs: swapResult.routerArgs,
          } as const
        }

        return {
          status: swapResult.status,
          hasExecutionArgs: false,
          ...swapResult.routeMetadata,
        } as const
      } catch (e) {
        swapRequestStatistics.requestRejected(
          ResponseRejectReason.UNKNOWN_EXCEPTION,
        )
        logger.error('Swap error', e)
        return error(500, 'Error computing path')
      }
    },
    {
      query: querySwapSchema,
    },
  )
