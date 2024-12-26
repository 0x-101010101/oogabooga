import * as _ from 'radash'
import invariant from 'tiny-invariant'
import type z from 'zod'
import type { SafePromise } from './safe'
import type { RetryConfigParams } from './types'

// Only check if run in bun
invariant(
  !process.versions?.bun || fetch.length === 1,
  'fetch has been modified, please update this file',
)

/**
 * Wrapper around native fetch API that retries up to 3 times
 */
export async function reliableFetch(
  request: Request,
  retryOptions?: RetryConfigParams,
): SafePromise<Awaited<ReturnType<typeof fetch>>> {
  return _.try(() => {
    return _.retry(retryOptions ?? {}, async () =>
      fetch(request).then((res) => {
        return res.ok
          ? res
          : res.text().then((text) => {
              throw new Error(text)
            })
      }),
    )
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
