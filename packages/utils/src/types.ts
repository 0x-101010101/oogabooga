export type WebAddress = `https://${string}`

export type SafePromise<T, E extends Error = Error> = Promise<
  [E, undefined] | [undefined, T]
>
