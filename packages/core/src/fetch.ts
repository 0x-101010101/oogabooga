import * as _ from 'radash'
import invariant from 'tiny-invariant'
import type z from 'zod'
import type { SafePromise } from './safe'
import type { RetryConfigParams } from './types'

export const DEFAULT_FETCH_TIMEOUT = 5000

// Only check if run in bun
invariant(
  !process.versions?.bun || fetch.length === 1,
  'fetch has been modified, please update this file',
)

const fetchWithTimeout = async (
  url: string,
  options: RequestInit,
  timeout: number,
): Promise<Response> => {
  const controller = new AbortController()
  const signal = controller.signal

  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, { ...options, signal })
    clearTimeout(timeoutId)
    return response
  } catch (error) {
    clearTimeout(timeoutId)
    throw error
  }
}

/**
 * Wrapper around native fetch API that retries up to 3 times
 * and returns a readable stream's reader.
 */
export async function reliableStream<T = ReadableStreamDefaultReader<any>>(
  request: Request,
  retryOptions?: RetryConfigParams,
  timeout = DEFAULT_FETCH_TIMEOUT,
): SafePromise<T> {
  return _.try(() => {
    return _.retry(retryOptions ?? {}, async () => {
      const response = await fetchWithTimeout(
        request.url,
        {
          method: request.method,
          headers: request.headers,
          body: request.body,
        },
        timeout,
      )

      if (!response.ok) {
        const text = await response.text()
        throw new Error(text)
      }

      if (!response?.body || typeof response.body.getReader !== 'function') {
        throw new Error(
          'Response body is not streamable or getReader is not available',
        )
      }

      return response.body.getReader() as T
    })
  })()
}

/**
 * Wrapper around native fetch API that retries up to 3 times
 */
export async function reliableFetch<T = any>(
  request: Request,
  retryOptions?: RetryConfigParams,
  timeout = DEFAULT_FETCH_TIMEOUT,
): SafePromise<T> {
  return _.try(() => {
    return _.retry(retryOptions ?? {}, async () => {
      const response = await fetchWithTimeout(
        request.url,
        {
          method: request.method,
          headers: request.headers,
          body: request.body,
        },
        timeout,
      )
      if (!response.ok) {
        const text = await response.text()
        throw new Error(text)
      }
      return response.json() as T
    })
  })()
}

/**
 * Wrapper around native fetch API that retries up to 3 times
 * Also includes automatic JSON parsing and validation against zod schema
 */
export async function reliableFetchJson<T extends z.ZodTypeAny>(
  schema: T,
  ...args: Parameters<typeof reliableFetch<z.infer<T>>>
): SafePromise<z.infer<T>, Error | z.ZodError> {
  const [err, res] = await reliableFetch<z.infer<T>>(...args)
  if (err) return [err, undefined]

  const jsonRes = await res.json()

  const data = schema.safeParse(jsonRes)
  if (!data.success) {
    return [data.error, undefined]
  }

  return [undefined, data.data as z.infer<T>]
}
