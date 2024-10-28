import * as _ from 'radash'
import type { GenericAsyncFunction, RetryConfigParams } from './types.ts'

/**
 * Set of functions to wrap around promises to make them safe
 * Also works to wrap around try catch statements
 */

export type SafePromise<T, E extends Error = Error> = Promise<
  SafeError<E> | SafeResult<T>
>

export type Safe<T, E extends Error> = SafeError<E> | SafeResult<T>

export type SafeResult<T> = [undefined, T]
export type SafeError<E extends Error | string> = [E, undefined]

export function safeResult<T>(res: T): SafeResult<T> {
  return [undefined, res]
}

export function safeErrorStr<T extends string>(err: T): SafeError<T> {
  return [err, undefined] as const
}

export function safeError<E extends Error>(err: E): SafeError<E> {
  return [err, undefined]
}

export async function safeTry<T>(promise: Promise<T>): SafePromise<T> {
  return _.try(() => promise)()
}

export async function safeReliableTry<TResponse, TParams extends any[]>(
  func: GenericAsyncFunction<TResponse, TParams>,
  ...args: [...TParams, RetryConfigParams?]
): SafePromise<Awaited<TResponse>> {
  const funcArgs = args.slice(0, func.length) as TParams
  const retryOptions = (args[func.length] || {}) as RetryConfigParams

  return _.try(() => {
    return _.retry(retryOptions, async () => func(...funcArgs))
  })()
}
