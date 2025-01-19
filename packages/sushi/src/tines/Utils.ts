import { logger } from '@oogabooga/core/logger'
import invariant from 'tiny-invariant'

export const DEFAULT_TIMEOUT = 30 * 1000

export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
}

export function ASSERT(f: () => boolean, t?: string) {
  if (process.env['NODE_ENV'] !== 'production') {
    if (!f() && t) logger.error(t, new Error(t))
  }
}

let DEBUG_MODE = false
export function DEBUG(f: () => unknown) {
  if (DEBUG_MODE) f()
}
export function DEBUG_MODE_ON(on: boolean) {
  DEBUG_MODE = on
}

export function closeValues(
  a: number,
  b: number,
  accuracy: number,
  logInfoIfFalse = '',
): boolean {
  if (accuracy === 0) return a === b
  if (Math.abs(a) < 1 / accuracy) return Math.abs(a - b) <= 10
  if (Math.abs(b) < 1 / accuracy) return Math.abs(a - b) <= 10
  const res = Math.abs(a / b - 1) < accuracy
  if (!res) {
    logger.info('Expected close: ', a, b, accuracy, logInfoIfFalse)
    // debugger
  }
  return res
}

export function calcSquareEquation(
  a: number,
  b: number,
  c: number,
): [number, number] {
  const D = b * b - 4 * a * c
  invariant(D >= 0, `Discriminant is negative! ${a} ${b} ${c}`)
  const sqrtD = Math.sqrt(D)
  return [(-b - sqrtD) / 2 / a, (-b + sqrtD) / 2 / a]
}

// returns such x > 0 that f(x) = out or 0 if there is no such x or f defined not everywhere
// hint - approximation of x to spead up the algorithm
// f assumed to be continues monotone growth function defined everywhere
export function revertPositive(
  f: (x: number) => number,
  out: number,
  hint = 1,
) {
  try {
    if (out <= f(0)) return 0
    let min
    let max
    if (f(hint) > out) {
      min = hint / 2
      while (f(min) > out) min /= 2
      max = min * 2
    } else {
      max = hint * 2
      while (f(max) < out) max *= 2
      min = max / 2
    }

    while (max / min - 1 > 1e-4) {
      const x0: number = (min + max) / 2
      const y0 = f(x0)
      if (out === y0) return x0
      if (out < y0) max = x0
      else min = x0
    }
    return (min + max) / 2
  } catch (_e) {
    return 0
  }
}

export function getBigInt(value: number): bigint {
  const v = Math.abs(value)
  if (v < Number.MAX_SAFE_INTEGER) return BigInt(Math.round(value))

  const exp = Math.floor(Math.log(v) / Math.LN2)
  invariant(exp >= 51, 'Internal Error 314')
  const shift = exp - 51
  const mant = Math.round(v / 2 ** shift)
  const res = BigInt(mant) * 2n ** BigInt(shift)
  return value > 0 ? res : res * -1n
}

export function fastArrayMerge<T>(
  base: [number, T][],
  ins: [number, T][],
): [number, T][] {
  if (base.length === 0) {
    return ins.sort((a, b) => a[0] - b[0])
  }
  // Now base is not empty

  for (let i = ins.length - 1; i >= 0; --i) {
    const value = (ins[i] as [number, T])[0]
    let low = 0
    let up = base.length
    while (low < up) {
      const middle = (low + up) >> 1
      const diff = (base[middle] as [number, T])[0] - value
      if (diff > 0) up = middle
      else if (diff < 0) low = middle + 1
      else {
        low = middle
        break
      }
    }
    base.splice(low, 0, ins[i] as [number, T])
  }
  return base
}

export const fetchWithTimeout = async (
  url: string,
  options: RequestInit,
  timeout: number,
) => {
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

export const get = async <T = unknown>(
  url: string,
  config?: RequestInit,
): Promise<{ response: Response; result: T }> => {
  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: {
          ...DEFAULT_HEADERS,
          ...config?.headers,
        },
        ...config,
      },
      DEFAULT_TIMEOUT,
    )

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    const result = (await response.json()) as T
    return { response, result }
  } catch (error: any) {
    throw new Error(error)
  }
}

export const post = async <T = unknown, D = any>(
  url: string,
  data?: D,
  config?: RequestInit,
): Promise<T> => {
  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          ...DEFAULT_HEADERS,
          ...config?.headers,
        },
        body: JSON.stringify(data),
        ...config,
      },
      DEFAULT_TIMEOUT,
    )

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`)
    }

    return (await response.json()) as T
  } catch (error: any) {
    throw new Error(error)
  }
}
