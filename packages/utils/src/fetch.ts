import * as _ from 'radash'
import type z from 'zod'
import type { SafePromise } from './safe'

/**
 * Wrapper around native fetch API that retries up to 3 times
 */
export async function reliableFetch(
  ...args: Parameters<typeof fetch>
): SafePromise<Awaited<ReturnType<typeof fetch>>> {
  return _.try(() =>
    _.retry({}, async () =>
      fetch(...args).then((res) => (res.ok ? res : Promise.reject(res))),
    ),
  )()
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
