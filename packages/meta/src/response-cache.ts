import { logger } from '@oogabooga/core/logger'
import type { ChainId } from '@oogabooga/graph/chain'
import type { RedisClient } from 'bun'
import type { Address } from 'viem'
import type { AggregatorId, SimulatedQuoteWithoutInternalData } from './types'

const DEFAULT_TTL = 3 // 3 seconds

export class ResponseCache {
  private redis: RedisClient
  private chainId: ChainId

  constructor(options: {
    chainId: ChainId
    redis: RedisClient
  }) {
    this.redis = options.redis
    this.chainId = options.chainId
  }

  private getResponseKey(
    tokenIn: Address,
    tokenOut: Address,
    amountIn: bigint,
    slippage: number,
    aggregator: AggregatorId,
  ): string {
    return `response:${this.chainId}:${tokenIn}:${tokenOut}:${amountIn}:${slippage}:${aggregator}`
  }

  async getResponses(
    tokenIn: Address,
    tokenOut: Address,
    amountIn: bigint,
    slippage: number,
    aggregators: AggregatorId[],
  ): Promise<SimulatedQuoteWithoutInternalData[]> {
    try {
      const keys = aggregators.map((aggregator) =>
        this.getResponseKey(tokenIn, tokenOut, amountIn, slippage, aggregator),
      )
      const cached = await Promise.all(keys.map((key) => this.redis.get(key)))

      const validCached = cached.filter((cached) => cached !== null)
      if (validCached.length === 0) {
        return []
      }

      const parsed = validCached.map((cached) => {
        const parsed = JSON.parse(cached)
        // Convert string numbers back to bigint
        return {
          ...parsed,
          amountIn: BigInt(parsed.amountIn),
          amountOut: BigInt(parsed.amountOut),
          fee: BigInt(parsed.fee),
          value: BigInt(parsed.value),
          gas: BigInt(parsed.gas),
          simulationAmountOut: BigInt(parsed.simulationAmountOut),
          minAmountOut: BigInt(parsed.minAmountOut),
        }
      })

      return parsed
    } catch (error) {
      logger.error('Error getting simulation from cache', error, {
        tokenIn,
        tokenOut,
        amountIn,
        aggregators,
      })
      return []
    }
  }

  async setResponses(
    tokenIn: Address,
    tokenOut: Address,
    amountIn: bigint,
    slippage: number,
    quotes: SimulatedQuoteWithoutInternalData[],
  ): Promise<void> {
    try {
      const keys = quotes.map((quote) =>
        this.getResponseKey(
          tokenIn,
          tokenOut,
          amountIn,
          slippage,
          quote.aggregator,
        ),
      )

      const serialized = quotes.map((quote) => {
        // Create a clean object with only the fields we need, converting bigints to strings
        const serializableQuote = {
          status: quote.status,
          amountIn: quote.amountIn.toString(),
          aggregator: quote.aggregator,
          amountOut: quote.amountOut.toString(),
          fee: quote.fee.toString(),
          value: quote.value.toString(),
          gas: quote.gas.toString(),
          simulationAmountOut: quote.simulationAmountOut.toString(),
          priceImpact: quote.priceImpact,
          minAmountOut: quote.minAmountOut.toString(),
          routerAddr: quote.routerAddr,
          calldata: quote.calldata,
        }
        return JSON.stringify(serializableQuote)
      })

      await Promise.all(
        keys.map((key, index) => this.redis.set(key, serialized[index])),
      )
      await Promise.all(keys.map((key) => this.redis.expire(key, DEFAULT_TTL)))
    } catch (error) {
      logger.error('Error setting response in cache', error, {
        tokenIn,
        tokenOut,
        amountIn,
        slippage,
        quotes,
      })
    }
  }
}
