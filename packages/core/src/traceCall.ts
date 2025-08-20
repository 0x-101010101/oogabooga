import {
  BaseError,
  type Chain,
  type Client,
  formatTransactionRequest,
  numberToHex,
  type TransactionRequest,
  type Transport,
} from 'viem'
import { parseAccount } from 'viem/accounts'
import { prepareTransactionRequest } from 'viem/actions'
import { recoverAuthorizationAddress } from 'viem/experimental'
import { extract, getTransactionError } from 'viem/utils'
import { z } from 'zod'
import {
  type PrestateTrace,
  prestateTraceSchema,
  type RpcCallTrace,
  rpcCallTraceSchema,
  type TraceCallParameters,
  type TraceCallRpcSchema,
} from './tracer-schema'
/**
 * Traces a call.
 *
 * - JSON-RPC Methods: [`debug_traceCall`](https://www.quicknode.com/docs/ethereum/debug_traceCall)
 *
 * @param client - Client to use
 * @param parameters - {@link TraceCallParameters}
 * @returns The call trace. {@link RpcCallTrace}
 *
 * @example
 * import { createPublicClient, http, parseEther } from 'viem'
 * import { mainnet } from 'viem/chains'
 * import { traceCall } from 'viem-tracer'
 *
 * const client = createPublicClient({
 *   chain: mainnet,
 *   transport: http(),
 * })
 * const gasEstimate = await traceCall(client, {
 *   account: '0xA0Cf798816D4b9b9866b5330EEa46a18382f251e',
 *   to: '0x70997970c51812dc3a010c7d01b50e0d17dc79c8',
 *   value: parseEther('1'),
 * })
 */
export async function traceCall<chain extends Chain | undefined>(
  client: Client<Transport, chain>,
  {
    tracer = 'callTracer',
    tracerConfig,
    stateOverride,
    ...args
  }: TraceCallParameters<chain>,
): Promise<PrestateTrace | RpcCallTrace> {
  const account_ = args.account ?? client.account
  const account = account_ ? parseAccount(account_) : null

  try {
    const {
      accessList,
      authorizationList,
      blobs,
      blobVersionedHashes,
      blockNumber,
      blockTag = 'latest',
      data,
      gas,
      gasPrice,
      maxFeePerBlobGas,
      maxFeePerGas,
      maxPriorityFeePerGas,
      nonce,
      value,
      ...tx
    } = (await prepareTransactionRequest(client, {
      // biome-ignore lint/suspicious/noExplicitAny: not inferred correctly
      ...(args as any),
      parameters: ['blobVersionedHashes', 'chainId', 'fees', 'nonce', 'type'],
    })) as TraceCallParameters

    const blockNumberHex = blockNumber ? numberToHex(blockNumber) : undefined
    const blockRef = blockNumberHex || blockTag

    const to = await (async () => {
      // If `to` exists on the parameters, use that.
      if (tx.to) return tx.to

      // If no `to` exists, and we are sending a EIP-7702 transaction, use the
      // address of the first authorization in the list.
      if (authorizationList && authorizationList.length > 0)
        return await recoverAuthorizationAddress({
          authorization: authorizationList[0]!,
        }).catch(() => {
          throw new BaseError(
            '`to` is required. Could not infer from `authorizationList`',
          )
        })

      // Otherwise, we are sending a deployment transaction.
      return undefined
    })()

    const chainFormat = client.chain?.formatters?.transactionRequest?.format
    const format = chainFormat || formatTransactionRequest

    const request = format({
      // Pick out extra data that might exist on the chain's transaction request type.
      ...extract(tx, { format: chainFormat }),
      from: account?.address,
      accessList,
      authorizationList,
      blobs,
      blobVersionedHashes,
      data,
      gas,
      gasPrice,
      maxFeePerBlobGas,
      maxFeePerGas,
      maxPriorityFeePerGas,
      nonce,
      to,
      value,
    } as TransactionRequest)

    // Prepare tracer options
    const tracerOptions = {
      tracer,
      ...(tracerConfig && { tracerConfig }),
      ...(stateOverride && { stateOverrides: stateOverride }),
    }

    const trace = await client.request<TraceCallRpcSchema>(
      {
        method: 'debug_traceCall',
        params: [request, blockRef, tracerOptions],
      },
      { retryCount: 0 },
    )

    // Validate the trace result based on tracer type
    try {
      if (tracer === 'prestateTracer') {
        const validatedTrace = prestateTraceSchema.parse(trace)
        return validatedTrace
      } else {
        const validatedTrace = rpcCallTraceSchema.parse(trace)
        return validatedTrace
      }
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        throw new BaseError(
          `Invalid trace call result format: ${validationError.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join(', ')}`,
        )
      }
      throw validationError
    }
  } catch (err) {
    throw getTransactionError(err as BaseError, {
      ...args,
      account,
      chain: client.chain,
    })
  }
}
