import { Elysia } from '@oogabooga/core/elysia'
import { Native, USDC, USDT, WNATIVE_ADDRESS } from 'sushi'
import { STABLES } from 'sushi/config'
import { type RPool, type RToken, getTokenPriceReasoning } from 'sushi/tines'
import type { Address } from 'viem'
import { RequestStatistics } from '../../RequestStatistics.js'
import { CHAIN_ID, ROUTER_CONFIG } from '../../config.js'
import { historicalPriceprovider } from '../../services.js'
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
    historicalPriceprovider,
  })
  .get(
    '',
    ({
      set,
      query: { currency = Currency.USD, oldPrices },
      historicalPriceprovider,
    }) => {
      set.headers['cache-control'] =
        `maxage=${historicalPriceprovider.priceProvider.priceUpdateInterval}`
      priceStatistics.addAllRequest()

      if (
        ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] ===
          true &&
        oldPrices !== true
      ) {
        return currency === Currency.USD
          ? historicalPriceprovider.extractorClient.getPrices()
          : {}
      }

      // Inject bera as zeroaddress on prices if it exists
      const prices = {
        ...historicalPriceprovider.priceProvider.prices[currency],
      }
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
      historicalPriceprovider,
      params: { address },
      query: { currency = Currency.USD, oldPrices, reasoning },
    }) => {
      set.headers['cache-control'] =
        `maxage=${historicalPriceprovider.priceProvider.priceUpdateInterval}`
      if (
        ROUTER_CONFIG[CHAIN_ID]?.['experimantalPriceIncrementalMode'] ===
          true &&
        oldPrices !== true
      ) {
        if (reasoning) {
          return makeHTMLReasoning(
            historicalPriceprovider.extractorClient.getPriceReasoning(
              address,
            ) ?? ['Internal Error'],
          )
        }
        if (currency === Currency.USD) {
          const price =
            historicalPriceprovider.extractorClient.getPrice(address)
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
              historicalPriceprovider.extractorClient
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
          historicalPriceprovider.priceProvider.prices[currency] ===
            undefined ||
          historicalPriceprovider.priceProvider.prices[currency][address] ===
            undefined
        ) {
          priceStatistics.addUnKnownRequest()
          return
        }
        priceStatistics.addKnownRequest()
        return historicalPriceprovider.priceProvider.prices[currency][address]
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
