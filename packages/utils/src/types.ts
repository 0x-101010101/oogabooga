import type * as _ from 'radash'
import { type Address, zeroAddress } from 'viem'

export type WebAddress = `https://${string}`

/**
 * Typesafe way to check if item is in array and assigns correct type to it
 */
export function isInArray<T, A extends T>(
  item: T,
  array: readonly A[],
): item is A {
  return array.includes(item as A)
}

export type RetryConfigParams = Parameters<typeof _.retry>[0]

export type GenericAsyncFunction<TResponse, TParams extends any[] = []> = (
  ...args: TParams
) => Promise<TResponse>

const NATIVE_TOKEN_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'
const NATIVE_TOKEN_ADDRESS_V2 = zeroAddress

export function isNativeAddress(addr: Address): boolean {
  return (
    addr.toLowerCase() === NATIVE_TOKEN_ADDRESS.toLowerCase() ||
    addr === NATIVE_TOKEN_ADDRESS_V2
  )
}
