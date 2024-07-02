import * as _ from 'radash'

/**
 * Set of functions to wrap around promises to make them safe
 * Also works to wrap around try catch statements
 */

export type SafePromise<T, E extends Error = Error> = Promise<
  SafeError<E> | SafeResult<T>
>

export type Safe<T, E extends Error> = SafeError<E> | SafeResult<T>

export type SafeResult<T> = [undefined, T]
export type SafeError<E extends Error> = [E, undefined]

export function safeResult<T>(res: T): SafeResult<T> {
  return [undefined, res]
}

export function safeError<E extends Error>(err: E): SafeError<E> {
  return [err, undefined]
}

export async function safeTry<T>(promise: Promise<T>): SafePromise<T> {
  return _.try(() => promise)()
}

export async function safeReliableTry<T>(
  fn: () => Promise<T>,
  options = {
    times: 3,
  },
): SafePromise<T> {
  return _.try(() => _.retry(options, fn))()
}
