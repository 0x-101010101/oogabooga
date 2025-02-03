import { reliableFetchJson } from '@oogabooga/core'
import * as z from 'zod'
import type { MakeRpcCallInput } from '../types/rpc'

const RpcResponseSchema = z.object({
  jsonrpc: z.string(),
  id: z.number(),
  result: z.unknown(),
})

export class RpcCaller {
  private readonly rpc: string

  constructor(rpcUrl: string) {
    this.rpc = rpcUrl
  }

  public async makeRpcCall<R>({
    rpc,
    method,
    params,
  }: MakeRpcCallInput): Promise<R> {
    const body = {
      method,
      id: 1337,
      jsonrpc: '2.0',
      params: params,
    }

    const url = rpc || this.rpc
    const request = new Request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const [error, response] = await reliableFetchJson(
      RpcResponseSchema,
      request,
    )

    if (error) {
      throw new Error(`RPC call failed: ${error.message}`)
    }

    return response.result as R
  }
}
