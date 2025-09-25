import { logger } from '@oogabooga/core/logger'
import type { ChainId, PoolCode } from '@oogabooga/graph'
import { type PublicClient, parseUnits } from 'viem'

export const DEFAULT_TIMEOUT = 30 * 1000

export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
}

export const delay = async (ms: number) =>
  new Promise((res) => setTimeout(res, ms))

export async function repeatAsync<RetType>(
  times: number,
  delayBetween: number,
  action: () => Promise<RetType>,
  failed: (e?: unknown) => void,
  print?: string,
) {
  let lastException
  for (let i = 0; i < times; ++i) {
    try {
      const ret = await action()
      if (print && i > 0) logger.info(`attemps ${print}: ${i + 1}`)
      return ret
    } catch (e) {
      lastException = e
      if (delayBetween) await delay(delayBetween)
    }
  }
  failed(lastException)
}

export async function repeat<RetType>(
  times: number,
  action: () => Promise<RetType>,
): Promise<RetType> {
  for (let i = 0; i < times - 1; ++i) {
    try {
      return await action()
    } catch (_e) {
      // skip
    }
  }
  return await action()
}

export function getValidatedChainId<T extends ChainId = ChainId>(
  client: PublicClient,
  supportedChains: readonly T[],
): T {
  if (!client.chain) {
    throw Error('Chain not available')
  }

  if (!supportedChains.includes(client.chain.id as T)) {
    throw Error('Chain id not supported')
  }

  return client.chain.id as T
}

export const TokenDecimalThresholds: Readonly<Record<number, bigint>> = {
  [18]: parseUnits('1', 9),
  [8]: parseUnits('0.1', 2),
  [6]: parseUnits('0.1', 2),
}

const thresholdFor = (decimals: number): bigint =>
  TokenDecimalThresholds[decimals] ?? parseUnits('1', 6)

export const poolReservesFilter = ({ pool }: PoolCode): boolean => {
  const { token0, token1, reserve0, reserve1 } = pool

  if (reserve0 === -1n || reserve1 === -1n) return true

  const min0 = thresholdFor(token0.decimals)
  const min1 = thresholdFor(token1.decimals)

  // keep pools if there is liquidity on one side as to
  // not block pools where swaps are possible on side of the pool
  return reserve0 > min0 || reserve1 > min1
}
