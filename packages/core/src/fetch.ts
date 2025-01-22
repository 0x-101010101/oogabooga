import * as _ from 'radash'
import invariant from 'tiny-invariant'
import type z from 'zod'
import type { SafePromise } from './safe'
import type { RetryConfigParams } from './types'

const DEFAULT_FETCH_TIMEOUT = 5000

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
    return response
  } catch (error) {
    // biome-ignore lint/complexity/noUselessCatch: <explanation>
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Generic Wrapper around native fetch API that retries up to 3 times
 */
export async function reliableFetch(
  request: Request,
  retryOptions?: RetryConfigParams,
  timeout = DEFAULT_FETCH_TIMEOUT,
): SafePromise<Awaited<ReturnType<typeof fetch>>> {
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
      return response
    })
  })()
}

/**
 * Wrapper around native fetch API that retries up to 3 times
 * Also includes automatic JSON parsing and validation against zod schema
 */
export async function reliableFetchJson<T extends z.ZodTypeAny>(
  schema: T,
  ...args: Parameters<typeof reliableFetch>
): SafePromise<z.infer<T>, Error | z.ZodError> {
  const [err, res] = await reliableFetch(...args)
  if (err) return [err, undefined]

  const jsonRes = await res.json()

  const data = schema.safeParse(jsonRes)
  if (!data.success) {
    return [data.error, undefined]
  }

  return [undefined, data.data as z.infer<T>]
}
