import { Elysia } from '@oogabooga/core/elysia'
import { STABLES } from 'sushi/config'
import { USDC, USDT } from 'sushi/currency'
import { type RPool, type RToken, getTokenPriceReasoning } from 'sushi/tines'
import { RequestStatistics } from '../../RequestStatistics.js'
import { CHAIN_ID, ROUTER_CONFIG } from '../../config.js'
import { priceProvider, routerProvider } from '../../services.js'
import { paramSwapSchema } from '../swap/schema.js'
import {
  Currency,
  allPricesSchema,
  paramPriceSchema,
  singleAddressSchema,
} from './schema.js'

const priceStatistics = new RequestStatistics('Prices', 60_000) // update log once per min
priceStatistics.start()

export const prices = new Elysia({ prefix: `/price/v1` })
  .decorate({
    routerProvider,
    priceProvider,
  })
  .get(
    '/:chainId',
    ({
      set,
      query: { currency = Currency.USD, oldPrices },
      params: { chainId },
      routerProvider,
      priceProvider,
      error,
    }) => {
      set.headers['cache-control'] =
        `maxage=${priceProvider.priceUpdateInterval}`
      priceStatistics.addAllRequest()

      if (chainId !== CHAIN_ID) {
        return error(400, `Invalid chainId: ${chainId}`)
      }

      if (
        ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] ===
          true &&
        oldPrices !== true
      ) {
        return currency === Currency.USD
          ? routerProvider.extractorClient.getPrices()
          : {}
      }

      return priceProvider.prices[currency]
    },
    {
      query: allPricesSchema,
      params: paramSwapSchema,
    },
  )
  .get(
    '/:chainId/:address',
    ({
      set,
      routerProvider,
      priceProvider,
      params: { address },
      query: { currency = Currency.USD, oldPrices, reasoning },
    }) => {
      set.headers['cache-control'] =
        `maxage=${priceProvider.priceUpdateInterval}`
      if (
        ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] ===
          true &&
        oldPrices !== true
      ) {
        if (reasoning) {
          return makeHTMLReasoning(
            routerProvider.extractorClient.getPriceReasoning(address) ?? [
              'Internal Error',
            ],
          )
        }
        if (currency === Currency.USD) {
          const price = routerProvider.extractorClient.getPrice(address)
          if (price !== undefined) {
            priceStatistics.addKnownRequest()
            return price
          } else {
            priceStatistics.addUnKnownRequest()
            return
          }
        } else return
      } else {
        if (reasoning) {
          return makeHTMLReasoning(
            getTokenPriceReasoning(
              routerProvider.extractorClient
                .getCurrentPoolCodes()
                .map((p) => p.pool) as RPool[],
              (USDT[CHAIN_ID as keyof typeof USDT] ??
                USDC[CHAIN_ID as keyof typeof USDC] ??
                STABLES[CHAIN_ID][0]) as RToken,
              address,
              1000,
            ),
          )
        }
        if (
          priceProvider.prices[currency] === undefined ||
          priceProvider.prices[currency][address] === undefined
        ) {
          priceStatistics.addUnKnownRequest()
          return
        }
        priceStatistics.addKnownRequest()
        return priceProvider.prices[currency][address]
      }
    },
    {
      params: paramPriceSchema,
      query: singleAddressSchema,
    },
  )

function makeHTMLReasoning(reasoning: string[]) {
  return `<html>
    <head/>
    <body>
      <font face="Courier">
      ${reasoning.map((r) => `<p>${r}</p>`).join('\n')}
      </font>
    </body>
</html`.replace(/[^ ]*\$/g, (s) => `<b>${s}</b>`)
}
