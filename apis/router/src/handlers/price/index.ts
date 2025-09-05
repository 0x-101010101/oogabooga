import { Elysia } from '@oogabooga/core/elysia'
import { STABLES } from '@oogabooga/graph/config'
import { Native, USDC, WNATIVE_ADDRESS } from '@oogabooga/graph/currency'
import { getTokenPriceReasoning, type RToken } from '@oogabooga/graph/tines'
import type { Address } from 'viem'
import { CHAIN_ID, ROUTER_CONFIG } from '../../config.js'
import { RequestStatistics } from '../../RequestStatistics.js'
import { extractorClient, priceProvider } from '../../services.js'
import {
  allPricesSchema,
  Currency,
  paramPriceSchema,
  singleAddressSchema,
} from './schema.js'

const priceStatistics = new RequestStatistics('Prices', 60_000) // update log once per min
priceStatistics.start()

export const prices = new Elysia({ prefix: `/price/v1` })
  .decorate({
    extractorClient,
    priceProvider,
  })
  .get(
    '',
    ({
      set,
      query: {
        currency = Currency.USD,
        // oldPrices
      },
      // extractorClient,
      priceProvider,
    }) => {
      set.headers['cache-control'] =
        `maxage=${priceProvider.priceUpdateInterval}, s-maxage=${priceProvider.priceUpdateInterval}`
      priceStatistics.addAllRequest()

      // Disable incremental mode for now
      // if (
      //   ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] ===
      //     true &&
      //   oldPrices !== true
      // ) {
      //   return currency === Currency.USD ? extractorClient.getPrices() : {}
      // }

      // Inject bera as zeroaddress on prices if it exists
      const prices = { ...priceProvider.prices[currency] }
      prices[Native.onChain(CHAIN_ID).address] =
        prices[WNATIVE_ADDRESS[CHAIN_ID].toLowerCase() as Address]

      return prices
    },
    {
      query: allPricesSchema,
    },
  )
  .get(
    '/:address',
    ({
      set,
      extractorClient,
      priceProvider,
      params: { address },
      query: { currency = Currency.USD, reasoning },
    }) => {
      set.headers['cache-control'] =
        `maxage=${priceProvider.priceUpdateInterval}`
      if (reasoning) {
        return makeHTMLReasoning(
          getTokenPriceReasoning(
            extractorClient.getCurrentPoolCodes().map((p) => p.pool),
            (USDC[CHAIN_ID as keyof typeof USDC] ??
              STABLES[CHAIN_ID][0]) as RToken,
            address,
            ROUTER_CONFIG,
            1000,
          ),
        )
      }
      if (priceProvider.prices[currency]?.[address] === undefined) {
        priceStatistics.addUnKnownRequest()
        return
      }
      priceStatistics.addKnownRequest()
      return priceProvider.prices[currency][address]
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
