import type { BaseError, Chain, Client, Hash, Transport } from 'viem'
import { getTransactionError } from 'viem/utils'
import type { RpcCallTrace } from './traceCall'

export type TraceTransactionRpcSchema = {
  Method: 'debug_traceTransaction'
  Parameters:
    | [Hash]
    | [
        Hash,
        {
          tracer?: 'callTracer' | 'prestateTracer' | '4byteTracer' | string
          tracerConfig?: {
            onlyTopCall?: boolean
            withLog?: boolean
            diffMode?: boolean
            [key: string]: unknown
          }
        },
      ]
  ReturnType: unknown // Can be RpcCallTrace, prestateTrace, or other formats depending on tracer
}

export type RpcPrestateTrace = {
  pre?: Record<
    string,
    {
      balance?: string
      nonce?: number
      code?: string
      storage?: Record<string, string>
    }
  >
  post?: Record<
    string,
    {
      balance?: string
      nonce?: number
      code?: string
      storage?: Record<string, string>
    }
  >
}

export type Rpc4ByteTrace = Record<string, number>

export type TraceTransactionParameters = {
  hash: Hash
  tracer?: 'callTracer' | 'prestateTracer' | '4byteTracer' | string
  tracerConfig?: {
    onlyTopCall?: boolean
    withLog?: boolean
    diffMode?: boolean
    [key: string]: unknown
  }
}

/**
 * Traces a transaction that has already been executed.
 *
 * - JSON-RPC Methods: [`debug_traceTransaction`](https://geth.ethereum.org/docs/rpc/debug#debug_tracetransaction)
 *
 * @param client - Client to use
 * @param parameters - {@link TraceTransactionParameters}
 * @returns The transaction trace. Format depends on the tracer used.
 *
 * @example
 * import { createPublicClient, http } from 'viem'
 * import { mainnet } from 'viem/chains'
 * import { traceTransaction } from './traceTransaction'
 *
 * const client = createPublicClient({
 *   chain: mainnet,
 *   transport: http(),
 * })
 *
 * // Trace with callTracer
 * const callTrace = await traceTransaction(client, {
 *   hash: '0x...',
 *   tracer: 'callTracer',
 *   tracerConfig: { onlyTopCall: false, withLog: true }
 * })
 *
 * // Trace with prestateTracer
 * const prestateTrace = await traceTransaction(client, {
 *   hash: '0x...',
 *   tracer: 'prestateTracer',
 *   tracerConfig: { diffMode: true }
 * })
 *
 * // Trace with 4byteTracer
 * const fourByteTrace = await traceTransaction(client, {
 *   hash: '0x...',
 *   tracer: '4byteTracer'
 * })
 */
export async function traceTransaction<chain extends Chain | undefined>(
  client: Client<Transport, chain>,
  { hash, tracer = 'callTracer', tracerConfig }: TraceTransactionParameters,
): Promise<RpcCallTrace | RpcPrestateTrace | Rpc4ByteTrace> {
  try {
    const trace = await client.request<TraceTransactionRpcSchema>(
      {
        method: 'debug_traceTransaction',
        params: tracerConfig
          ? [
              hash,
              {
                tracer,
                tracerConfig,
              },
            ]
          : [hash, { tracer }],
      },
      { retryCount: 0 },
    )

    return trace
  } catch (err) {
    throw getTransactionError(err as BaseError, {
      account: null,
      chain: client.chain,
    })
  }
}

/**
 * Convenience function to trace a transaction with callTracer
 */
export async function traceTransactionCalls<chain extends Chain | undefined>(
  client: Client<Transport, chain>,
  hash: Hash,
  config?: { onlyTopCall?: boolean; withLog?: boolean },
): Promise<RpcCallTrace> {
  return traceTransaction(client, {
    hash,
    tracer: 'callTracer',
    ...(config && { tracerConfig: config }),
  }) as Promise<RpcCallTrace>
}

/**
 * Convenience function to trace a transaction with prestateTracer
 */
export async function traceTransactionPrestate<chain extends Chain | undefined>(
  client: Client<Transport, chain>,
  hash: Hash,
  config?: { diffMode?: boolean },
): Promise<RpcPrestateTrace> {
  return traceTransaction(client, {
    hash,
    tracer: 'prestateTracer',
    ...(config && { tracerConfig: config }),
  }) as Promise<RpcPrestateTrace>
}

/**
 * Convenience function to trace a transaction with 4byteTracer
 */
export async function traceTransaction4Byte<chain extends Chain | undefined>(
  client: Client<Transport, chain>,
  hash: Hash,
): Promise<Rpc4ByteTrace> {
  return traceTransaction(client, {
    hash,
    tracer: '4byteTracer',
  }) as Promise<Rpc4ByteTrace>
}
