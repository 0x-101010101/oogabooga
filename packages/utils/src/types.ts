import type * as _ from 'radash'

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

export type FetchParams = Parameters<typeof fetch>

export type RetryConfigParams = Parameters<typeof _.retry>[0]

export type GenericAsyncFunction<TResponse, TParams extends any[] = []> = (
  ...args: TParams
) => Promise<TResponse>
